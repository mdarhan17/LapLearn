import bcrypt from 'bcryptjs';
import { aiEnabled, env } from '../config/env.js';
import { createToken } from '../middleware/auth.js';
import { Setting, User } from '../models/index.js';
import HttpError from '../utils/HttpError.js';
import { currentStreak } from '../utils/points.js';

// What the browser needs to know about the logged-in user.
async function publicUser(user) {
  await user.populate('resume', 'originalName size');
  const data = user.toObject();
  delete data.password;
  delete data.tokenVersion;
  return { ...data, streak: currentStreak(user) };
}

export async function register(req, res) {
  const { name, email, password, college } = req.body;
  const isFirst = (await User.estimatedDocumentCount()) === 0;
  const settings = await Setting.load();
  if (!isFirst && !settings.registrationOpen) throw new HttpError(403, 'Registration is closed at the moment.');
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists.');

  const details = { name, email, college, password: await bcrypt.hash(password, 10) };
  let user;
  try {
    // The first user becomes admin. isOwner is unique, so two people can never both win.
    user = await User.create(isFirst ? { ...details, role: 'admin', isOwner: true } : { ...details, role: 'student' });
  } catch (error) {
    if (!(isFirst && error.code === 11000 && error.keyPattern?.isOwner)) throw error;
    user = await User.create({ ...details, role: 'student' });
  }
  res.status(201).json({ token: createToken(user), user: await publicUser(user) });
}

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password +tokenVersion');
  const ok = user && (await bcrypt.compare(req.body.password, user.password));
  // The same message for both cases, so nobody can find out which emails exist.
  if (!ok) throw new HttpError(401, 'Wrong email or password.');
  if (!user.isActive) throw new HttpError(403, 'Your account is deactivated. Please contact the admin.');
  res.json({ token: createToken(user), user: await publicUser(user) });
}

export async function me(req, res) {
  res.json({ user: await publicUser(req.user), aiEnabled: aiEnabled(), aiDailyLimit: env.ai.dailyLimit });
}

export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!(await bcrypt.compare(req.body.currentPassword, user.password))) throw new HttpError(400, 'Your current password is not correct.');
  user.password = await bcrypt.hash(req.body.newPassword, 10);
  user.tokenVersion += 1; // logs out all other devices
  await user.save();
  res.json({ message: 'Password changed.', token: createToken(user) });
}
