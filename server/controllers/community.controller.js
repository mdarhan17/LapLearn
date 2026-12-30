// Doubts (questions and answers) and announcements
import { Announcement, Batch, Course, Doubt, Enrollment, User } from '../models/index.js';
import { ACTIVE_ENROLLMENT, getManagedCourse, getOpenCourse } from '../utils/access.js';
import { sameId } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify, studentsOfBatch, studentsOfCourse } from '../utils/notify.js';

export async function listDoubts(req, res) {
  await getOpenCourse(req.user, req.query.course);
  const filter = { course: req.query.course };
  if (req.query.solved) filter.solved = req.query.solved === 'true';
  res.json(await Doubt.find(filter).sort('solved -createdAt').limit(100).populate('author', 'name avatar role').populate('answers.author', 'name avatar role'));
}

export async function askDoubt(req, res) {
  const { course, manager } = await getOpenCourse(req.user, req.body.course);
  const doubt = await Doubt.create({ ...req.body, author: req.user._id });
  if (!manager) await notify(course.trainer, { type: 'message', title: `New doubt in ${course.title}`, text: doubt.title, link: `/app/courses/${course._id}/doubts` });
  res.status(201).json(doubt);
}

async function findDoubt(req) {
  const doubt = await Doubt.findById(req.params.id);
  if (!doubt) throw new HttpError(404, 'Doubt not found.');
  const access = await getOpenCourse(req.user, doubt.course);
  return { doubt, ...access };
}

export async function answerDoubt(req, res) {
  const { doubt } = await findDoubt(req);
  doubt.answers.push({ author: req.user._id, text: req.body.text });
  await doubt.save();
  if (!sameId(doubt.author, req.user)) await notify(doubt.author, { type: 'message', title: `${req.user.name} answered your doubt`, text: doubt.title, link: `/app/courses/${doubt.course}/doubts` });
  res.status(201).json(doubt);
}

export async function solveDoubt(req, res) {
  const { doubt, manager } = await findDoubt(req);
  if (!manager && !sameId(doubt.author, req.user)) throw new HttpError(403, 'Only the person who asked or the trainer can do this.');
  doubt.solved = req.body.solved;
  await doubt.save();
  res.json(doubt);
}

export async function deleteDoubt(req, res) {
  const { doubt, manager } = await findDoubt(req);
  if (!manager && !sameId(doubt.author, req.user)) throw new HttpError(403, 'You can delete only your own doubts.');
  await doubt.deleteOne();
  res.json({ message: 'Doubt deleted.' });
}

// ---------- Announcements ----------

export async function listAnnouncements(req, res) {
  const { user } = req;
  let filter = {};
  if (user.role === 'student') {
    const rows = await Enrollment.find({ student: user._id, status: { $in: ACTIVE_ENROLLMENT } });
    filter = { $or: [{ scope: 'all' }, { scope: 'course', course: { $in: rows.map((r) => r.course) } }, { scope: 'batch', batch: { $in: rows.map((r) => r.batch) } }] };
  } else if (user.role === 'trainer') {
    filter = { $or: [{ scope: 'all' }, { course: { $in: await Course.find({ trainer: user._id }).distinct('_id') } }] };
  }
  if (req.query.course) {
    await getOpenCourse(user, req.query.course);
    filter = { $and: [filter, { course: req.query.course }] };
  }
  res.json(await Announcement.find(filter).sort('-createdAt').limit(60).populate('author', 'name avatar role').populate('course', 'title').populate('batch', 'name'));
}

export async function createAnnouncement(req, res) {
  const { scope, title, text } = req.body;
  let { course, batch } = req.body;
  let receivers;
  if (scope === 'all') {
    if (req.user.role !== 'admin') throw new HttpError(403, 'Only the admin can write to everyone.');
    course = batch = undefined;
    receivers = await User.find({ isActive: true, _id: { $ne: req.user._id } }).distinct('_id');
  } else {
    if (!course) throw new HttpError(400, 'Choose a course.');
    await getManagedCourse(req.user, course);
    if (scope === 'batch') {
      if (!batch || !(await Batch.exists({ _id: batch, course }))) throw new HttpError(400, 'Choose a batch of this course.');
      receivers = await studentsOfBatch(batch);
    } else {
      batch = undefined;
      receivers = await studentsOfCourse(course);
    }
  }
  const announcement = await Announcement.create({ scope, course, batch, title, text, author: req.user._id });
  await notify(receivers, { type: 'announcement', title, text: text.slice(0, 100), link: '/app/announcements' });
  res.status(201).json(announcement);
}

export async function deleteAnnouncement(req, res) {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new HttpError(404, 'Announcement not found.');
  if (req.user.role !== 'admin' && !sameId(announcement.author, req.user)) throw new HttpError(403, 'You can delete only your own announcements.');
  await announcement.deleteOne();
  res.json({ message: 'Announcement deleted.' });
}
