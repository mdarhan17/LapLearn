import { Notification, User, Enrollment } from '../models/index.js';
import { ACTIVE_ENROLLMENT } from './access.js';
import { getIo } from '../sockets/io.js';

// Saves a notification for each user and sends it live when they are online.
export async function notify(userIds, { type, title, text = '', link = '' }) {
  const ids = [...new Set([userIds].flat().map(String))];
  if (!ids.length) return;
  // Skip people who switched this type off in their settings.
  const users = await User.find({ _id: { $in: ids }, isActive: true, mutedNotifications: { $ne: type } }).distinct('_id');
  const saved = await Notification.insertMany(users.map((user) => ({ user, type, title, text, link })));
  saved.forEach((item) => getIo()?.to(`user:${item.user}`).emit('notification', item));
}

export const studentsOfCourse = (courseId) => Enrollment.find({ course: courseId, status: { $in: ACTIVE_ENROLLMENT } }).distinct('student');
export const studentsOfBatch = (batchId) => Enrollment.find({ batch: batchId, status: { $in: ACTIVE_ENROLLMENT } }).distinct('student');
export const allAdmins = () => User.find({ role: 'admin' }).distinct('_id');
