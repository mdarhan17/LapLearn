// Users, contact messages and site settings. Only the admin can use these.
import bcrypt from 'bcryptjs';
import { Application, Certificate, ContactMessage, Enrollment, Payment, Setting, User } from '../models/index.js';
import { getIo } from '../sockets/io.js';
import { contains, getPage, pageResult, sameId } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { getCourseProgress } from '../utils/progress.js';

export async function listUsers(req, res) {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.active) filter.isActive = req.query.active === 'true';
  if (req.query.search) filter.$or = ['name', 'email', 'college', 'usn'].map((field) => ({ [field]: contains(req.query.search) }));
  const page = getPage(req, 10);
  const [items, total] = await Promise.all([User.find(filter).sort('-createdAt _id').skip(page.skip).limit(page.limit), User.countDocuments(filter)]);
  res.json(pageResult(items, total, page));
}

// Short list for "choose a trainer" boxes
export async function trainerOptions(req, res) {
  res.json(await User.find({ role: 'trainer', isActive: true }).sort('name').select('name expertise'));
}

export async function createTrainer(req, res) {
  if (await User.exists({ email: req.body.email })) throw new HttpError(409, 'An account with this email already exists.');
  const password = await bcrypt.hash(req.body.password, 10);
  const trainer = await User.create({ ...req.body, password, role: 'trainer' });
  res.status(201).json({ _id: trainer._id, name: trainer.name, email: trainer.email, role: trainer.role });
}

async function findOther(req) {
  const user = await User.findById(req.params.id).select('+tokenVersion');
  if (!user) throw new HttpError(404, 'User not found.');
  if (sameId(user, req.user)) throw new HttpError(400, 'You cannot do this to your own account.');
  if (user.isOwner) throw new HttpError(403, 'The first admin account is protected.');
  return user;
}

export async function setActive(req, res) {
  const user = await findOther(req);
  user.isActive = req.body.isActive;
  user.tokenVersion += 1;
  await user.save();
  if (!user.isActive) getIo()?.in(`user:${user._id}`).disconnectSockets(true); // stop live chat now
  res.json({ message: user.isActive ? 'Account activated.' : 'Account deactivated.' });
}

export async function resetPassword(req, res) {
  const user = await findOther(req);
  user.password = await bcrypt.hash(req.body.password, 10);
  user.tokenVersion += 1;
  await user.save();
  res.json({ message: 'New password saved. Share it with the user in a safe way.' });
}

export async function userDetails(req, res) {
  const user = await User.findById(req.params.id).populate('resume', 'originalName');
  if (!user) throw new HttpError(404, 'User not found.');
  const student = user._id;
  const [enrollments, applications, certificates, payments] = await Promise.all([
    Enrollment.find({ student }).populate('course', 'title').populate('batch', 'name').lean(),
    Application.find({ student }).populate('internship', 'title').select('status internship'),
    Certificate.find({ student }),
    Payment.find({ student }),
  ]);
  for (const item of enrollments) item.percent = (await getCourseProgress(student, item.course._id)).percent;
  res.json({ user, enrollments, applications, certificates, payments });
}

export async function listContactMessages(req, res) {
  const page = getPage(req, 10);
  const [items, total] = await Promise.all([ContactMessage.find().sort('isRead -createdAt').skip(page.skip).limit(page.limit), ContactMessage.countDocuments()]);
  res.json(pageResult(items, total, page));
}

export async function readContactMessage(req, res) {
  await ContactMessage.updateOne({ _id: req.params.id }, { isRead: req.body.isRead });
  res.json({ ok: true });
}

export async function readSettings(req, res) {
  res.json(await Setting.load());
}

export async function saveSettings(req, res) {
  await Setting.load();
  res.json(await Setting.findOneAndUpdate({ key: 'main' }, req.body, { returnDocument: 'after' }));
}
