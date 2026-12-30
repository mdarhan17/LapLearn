import { User } from '../models/index.js';
import HttpError from '../utils/HttpError.js';
import { deleteFile, saveFile } from '../utils/files.js';
import { currentStreak, getBadges } from '../utils/points.js';
import { Application } from '../models/index.js';

export async function updateProfile(req, res) {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ message: 'Profile saved.' });
}

export async function updatePhoto(req, res) {
  if (!req.file) throw new HttpError(400, 'Choose a photo first.');
  req.user.avatar = `/uploads/${req.file.filename}`;
  await req.user.save();
  res.json({ message: 'Photo updated.', avatar: req.user.avatar });
}

export async function updateResume(req, res) {
  if (!req.file) throw new HttpError(400, 'Choose a resume file first.');
  const old = req.user.resume;
  const file = await saveFile(req.file, { owner: req.user._id, purpose: 'resume' });
  req.user.resume = file._id;
  await req.user.save();
  // Keep the old file when an application still uses it.
  if (old && !(await Application.exists({ resume: old }))) await deleteFile(old);
  res.json({ message: 'Resume uploaded.', resume: file });
}

export async function toggleSavedCourse(req, res) {
  const saved = req.user.savedCourses.some((id) => String(id) === req.params.courseId);
  await User.updateOne({ _id: req.user._id }, { [saved ? '$pull' : '$addToSet']: { savedCourses: req.params.courseId } });
  res.json({ saved: !saved });
}

// Extra feature: XP, streak and badges
export async function achievements(req, res) {
  const ahead = await User.countDocuments({ role: 'student', isActive: true, xp: { $gt: req.user.xp } });
  res.json({ xp: req.user.xp, streak: currentStreak(req.user), rank: ahead + 1, badges: await getBadges(req.user) });
}

// Shows only name, photo and points. Students can hide themselves in settings.
export async function leaderboard(req, res) {
  const students = await User.find({ role: 'student', isActive: true, showOnLeaderboard: true, xp: { $gt: 0 } })
    .sort({ xp: -1, name: 1 })
    .limit(20)
    .select('name avatar xp streak lastActiveDay');
  res.json(students.map((s) => ({ _id: s._id, name: s.name, avatar: s.avatar, xp: s.xp, streak: currentStreak(s) })));
}
