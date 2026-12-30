// Student actions inside a course: progress, notes, certificate rules and reviews.
import { Course, Enrollment, Lesson, LessonProgress, Review } from '../models/index.js';
import { getOpenCourse } from '../utils/access.js';
import HttpError from '../utils/HttpError.js';
import { addXp, XP } from '../utils/points.js';
import { checkCertificateRules, getCourseProgress } from '../utils/progress.js';

async function getStudentLesson(req) {
  const lesson = await Lesson.findById(req.params.lessonId);
  if (!lesson) throw new HttpError(404, 'Lesson not found.');
  const { enrollment } = await getOpenCourse(req.user, lesson.course);
  if (!enrollment) throw new HttpError(403, 'Only students can track progress.');
  return lesson;
}

export async function markLesson(req, res) {
  const lesson = await getStudentLesson(req);
  const { completed } = req.body;
  const key = { student: req.user._id, lesson: lesson._id };
  await LessonProgress.updateOne(key, { course: lesson.course, completed, completedAt: completed ? new Date() : null }, { upsert: true });

  // Points are given only the first time.
  let xp = 0;
  if (completed) {
    const first = await LessonProgress.updateOne({ ...key, xpGiven: { $ne: true } }, { xpGiven: true });
    if (first.modifiedCount) {
      xp = XP.lesson;
      await addXp(req.user._id, xp);
    }
  }
  const progress = await getCourseProgress(req.user._id, lesson.course);
  const lap = progress.laps.find((item) => String(item._id) === String(lesson.lap));
  res.json({ completed, xp, progress, lapFinished: completed && Boolean(lap?.completed) });
}

export async function saveNote(req, res) {
  const lesson = await getStudentLesson(req);
  await LessonProgress.updateOne({ student: req.user._id, lesson: lesson._id }, { course: lesson.course, note: req.body.note }, { upsert: true });
  res.json({ message: 'Note saved.' });
}

export async function certificateRules(req, res) {
  const { course, enrollment } = await getOpenCourse(req.user, req.params.id);
  if (!enrollment) throw new HttpError(403, 'Only students of this course can see this.');
  const [result, review] = await Promise.all([checkCertificateRules(req.user._id, course), Review.findOne({ student: req.user._id, course: course._id })]);
  res.json({ ...result, enrollmentStatus: enrollment.status, review });
}

export async function addReview(req, res) {
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.id, status: 'completed' });
  if (!enrollment) throw new HttpError(403, 'You can rate this course after you complete it.');
  const course = await Course.findById(req.params.id);
  await Review.findOneAndUpdate({ student: req.user._id, course: course._id }, { ...req.body, trainer: course.trainer }, { upsert: true, runValidators: true });

  // Save the new average on the course, so the course list stays fast.
  const [stats] = await Review.aggregate([{ $match: { course: course._id } }, { $group: { _id: null, average: { $avg: '$courseRating' }, count: { $sum: 1 } } }]);
  await Course.updateOne({ _id: course._id }, { ratingAverage: Math.round(stats.average * 10) / 10, ratingCount: stats.count });
  res.status(201).json({ message: 'Thank you for your feedback.' });
}
