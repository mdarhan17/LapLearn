import { Batch, Course, Enrollment, Lap, Lesson, LessonProgress, User } from '../models/index.js';
import { ACTIVE_ENROLLMENT, getManagedCourse, getOpenCourse } from '../utils/access.js';
import { deleteFile, saveFile } from '../utils/files.js';
import { contains, getPage, pageResult } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify, studentsOfCourse } from '../utils/notify.js';
import { getAttendance, getCourseProgress } from '../utils/progress.js';

async function checkTrainer(trainerId) {
  if (!(await User.exists({ _id: trainerId, role: 'trainer' }))) throw new HttpError(400, 'Choose a valid trainer.');
}

// ---------- Courses ----------

// Admin sees all courses, a trainer sees own courses, a student sees joined courses.
export async function myCourses(req, res) {
  if (req.user.role === 'student') {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .sort('-updatedAt')
      .populate({ path: 'course', populate: { path: 'trainer', select: 'name avatar' } })
      .populate('batch', 'name timing startDate endDate')
      .lean();
    for (const item of enrollments) {
      if (ACTIVE_ENROLLMENT.includes(item.status)) item.progress = await getCourseProgress(req.user._id, item.course._id);
    }
    return res.json({ items: enrollments, total: enrollments.length, page: 1, pages: 1 });
  }
  const filter = req.user.role === 'trainer' ? { trainer: req.user._id } : {};
  if (req.query.search) filter.title = contains(req.query.search);
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  const page = getPage(req, 9);
  const [items, total] = await Promise.all([
    Course.find(filter).sort('-createdAt _id').skip(page.skip).limit(page.limit).populate('trainer', 'name avatar').lean(),
    Course.countDocuments(filter),
  ]);
  for (const course of items) course.studentCount = await Enrollment.countDocuments({ course: course._id, status: { $in: ACTIVE_ENROLLMENT } });
  res.json(pageResult(items, total, page));
}

export async function createCourse(req, res) {
  const data = { ...req.body };
  if (req.user.role === 'trainer') data.trainer = req.user._id; // a trainer creates only own courses
  if (!data.trainer) throw new HttpError(400, 'Choose a trainer for this course.');
  await checkTrainer(data.trainer);
  res.status(201).json(await Course.create(data));
}

export async function updateCourse(req, res) {
  const course = await getManagedCourse(req.user, req.params.id);
  const data = { ...req.body };
  if (req.user.role === 'trainer') delete data.trainer; // only the admin can move a course
  if (data.trainer) await checkTrainer(data.trainer);
  Object.assign(course, data);
  await course.save();
  res.json(course);
}

export async function setCourseStatus(req, res) {
  const course = await getManagedCourse(req.user, req.params.id);
  if (req.body.status === 'published' && !(await Lesson.exists({ course: course._id }))) {
    throw new HttpError(400, 'Add at least one lap with one lesson before publishing.');
  }
  course.status = req.body.status;
  await course.save();
  res.json(course);
}

export async function setThumbnail(req, res) {
  const course = await getManagedCourse(req.user, req.params.id);
  if (!req.file) throw new HttpError(400, 'Choose an image first.');
  course.thumbnail = `/uploads/${req.file.filename}`;
  await course.save();
  res.json(course);
}

// The course room: laps, lessons and the progress of the student.
export async function courseRoom(req, res) {
  const { course, manager, enrollment } = await getOpenCourse(req.user, req.params.id);
  await course.populate('trainer', 'name avatar expertise');
  const [laps, lessons] = await Promise.all([
    Lap.find({ course: course._id }).sort('order').lean(),
    Lesson.find({ course: course._id }).sort('order').select('title lap minutes order materials videoUrl summary summaryPublished').lean(),
  ]);
  const done = manager ? [] : (await LessonProgress.find({ student: req.user._id, course: course._id, completed: true }).distinct('lesson')).map(String);
  laps.forEach((lap) => {
    lap.lessons = lessons
      .filter((lesson) => String(lesson.lap) === String(lap._id))
      .map(({ materials, summary, ...lesson }) => ({
        ...lesson,
        materialCount: materials.length,
        summaryWaiting: manager && Boolean(summary) && !lesson.summaryPublished,
        completed: done.includes(String(lesson._id)),
      }));
  });
  if (enrollment) await enrollment.populate('batch', 'name timing startDate endDate');
  res.json({ course, laps, manager, enrollment, progress: manager ? null : await getCourseProgress(req.user._id, course._id) });
}

// ---------- Laps ----------

export async function addLap(req, res) {
  const course = await getManagedCourse(req.user, req.params.id);
  const last = await Lap.findOne({ course: course._id }).sort('-order');
  res.status(201).json(await Lap.create({ course: course._id, title: req.body.title, order: (last?.order || 0) + 1 }));
}

async function findLap(req) {
  const lap = await Lap.findById(req.params.lapId);
  if (!lap) throw new HttpError(404, 'Lap not found.');
  await getManagedCourse(req.user, lap.course);
  return lap;
}

export async function updateLap(req, res) {
  const lap = await findLap(req);
  lap.title = req.body.title;
  await lap.save();
  res.json(lap);
}

export async function deleteLap(req, res) {
  const lap = await findLap(req);
  if (await Lesson.exists({ lap: lap._id })) throw new HttpError(400, 'Delete the lessons of this lap first.');
  await lap.deleteOne();
  res.json({ message: 'Lap deleted.' });
}

// Swaps the place of a lap or lesson with the one above or below it.
async function moveItem(Model, item, group, direction) {
  const up = direction === 'up';
  const other = await Model.findOne({ ...group, order: up ? { $lt: item.order } : { $gt: item.order } }).sort(up ? '-order' : 'order');
  if (!other) return;
  [item.order, other.order] = [other.order, item.order];
  await Promise.all([item.save(), other.save()]);
}

export async function moveLap(req, res) {
  const lap = await findLap(req);
  await moveItem(Lap, lap, { course: lap.course }, req.body.direction);
  res.json({ message: 'Order changed.' });
}

// ---------- Lessons ----------

export async function addLesson(req, res) {
  const lap = await findLap(req);
  const last = await Lesson.findOne({ lap: lap._id }).sort('-order');
  res.status(201).json(await Lesson.create({ ...req.body, course: lap.course, lap: lap._id, order: (last?.order || 0) + 1 }));
}

async function findLesson(req) {
  const lesson = await Lesson.findById(req.params.lessonId);
  if (!lesson) throw new HttpError(404, 'Lesson not found.');
  const course = await getManagedCourse(req.user, lesson.course);
  return { lesson, course };
}

export async function updateLesson(req, res) {
  const { lesson } = await findLesson(req);
  Object.assign(lesson, req.body);
  await lesson.save();
  res.json(lesson);
}

export async function moveLesson(req, res) {
  const { lesson } = await findLesson(req);
  await moveItem(Lesson, lesson, { lap: lesson.lap }, req.body.direction);
  res.json({ message: 'Order changed.' });
}

export async function deleteLesson(req, res) {
  const { lesson } = await findLesson(req);
  for (const material of lesson.materials) await deleteFile(material.file);
  await LessonProgress.deleteMany({ lesson: lesson._id });
  await lesson.deleteOne();
  res.json({ message: 'Lesson deleted.' });
}

export async function readLesson(req, res) {
  const lesson = await Lesson.findById(req.params.lessonId).populate('materials.file', 'originalName size mimeType').lean();
  if (!lesson) throw new HttpError(404, 'Lesson not found.');
  const { manager } = await getOpenCourse(req.user, lesson.course);
  if (!manager && !lesson.summaryPublished) lesson.summary = '';
  const progress = manager ? null : await LessonProgress.findOne({ student: req.user._id, lesson: lesson._id });
  res.json({ lesson, manager, completed: Boolean(progress?.completed), note: progress?.note || '' });
}

// ---------- Study material ----------

export async function addMaterial(req, res) {
  const { lesson, course } = await findLesson(req);
  const { title, url } = req.body;
  if (!req.file && !url) throw new HttpError(400, 'Choose a file or enter a video link.');
  const file = await saveFile(req.file, { owner: req.user._id, purpose: 'material', course: course._id });
  lesson.materials.push(file ? { title: title || file.originalName, kind: 'file', file: file._id } : { title: title || 'Video link', kind: 'link', url });
  await lesson.save();
  await notify(await studentsOfCourse(course._id), {
    type: 'material',
    title: `New material in ${course.title}`,
    text: lesson.title,
    link: `/app/courses/${course._id}/lessons/${lesson._id}`,
  });
  res.status(201).json(lesson);
}

export async function deleteMaterial(req, res) {
  const { lesson } = await findLesson(req);
  const material = lesson.materials.id(req.params.materialId);
  if (!material) throw new HttpError(404, 'Material not found.');
  await deleteFile(material.file);
  material.deleteOne();
  await lesson.save();
  res.json({ message: 'Material deleted.' });
}

// ---------- Batches ----------

export async function listBatches(req, res) {
  const { course } = await getOpenCourse(req.user, req.params.id);
  res.json(await Batch.find({ course: course._id }).sort('startDate'));
}

export async function addBatch(req, res) {
  const course = await getManagedCourse(req.user, req.params.id);
  if (req.body.endDate <= req.body.startDate) throw new HttpError(400, 'The end date must be after the start date.');
  res.status(201).json(await Batch.create({ ...req.body, course: course._id }));
}

async function findBatch(req) {
  const batch = await Batch.findById(req.params.batchId);
  if (!batch) throw new HttpError(404, 'Batch not found.');
  await getManagedCourse(req.user, batch.course);
  return batch;
}

export async function updateBatch(req, res) {
  const batch = await findBatch(req);
  if (req.body.endDate <= req.body.startDate) throw new HttpError(400, 'The end date must be after the start date.');
  // The check and the save happen in one step, so the limit can never go below the seats in use.
  const saved = await Batch.findOneAndUpdate({ _id: batch._id, seatsTaken: { $lte: req.body.seatLimit } }, req.body, { returnDocument: 'after' });
  if (!saved) throw new HttpError(400, `${batch.seatsTaken} seats are already taken. The limit cannot be lower.`);
  res.json(saved);
}

export async function deleteBatch(req, res) {
  const batch = await findBatch(req);
  if (await Enrollment.exists({ batch: batch._id })) throw new HttpError(400, 'Students are linked to this batch, so it cannot be deleted.');
  await batch.deleteOne();
  res.json({ message: 'Batch deleted.' });
}

// ---------- Students of a course, with progress ----------

export async function courseStudents(req, res) {
  const course = await getManagedCourse(req.user, req.params.id);
  const rows = await Enrollment.find({ course: course._id, status: { $in: ACTIVE_ENROLLMENT } })
    .populate('student', 'name email avatar phone college')
    .populate('batch', 'name')
    .lean();
  for (const row of rows) {
    const { percent, lapsDone, lapsTotal } = await getCourseProgress(row.student._id, course._id);
    row.progress = { percent, lapsDone, lapsTotal };
    row.attendance = await getAttendance(row.student._id, course._id);
  }
  res.json(rows);
}
