// Saving, checking and sending private files.
import { mkdirSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { StoredFile, Course, Conversation, Application, Submission } from '../models/index.js';
import { canChat, canManageCourse, canManageInternship, findEnrollment } from './access.js';
import { sameId } from './helpers.js';

export const privateDir = path.join(env.uploadDir, 'private');
export const publicDir = path.join(env.uploadDir, 'public');
[privateDir, publicDir].forEach((folder) => mkdirSync(folder, { recursive: true }));

// Turns the uploaded file into a StoredFile record. Returns undefined when there is no file.
export async function saveFile(file, details) {
  if (!file) return undefined;
  return StoredFile.create({
    ...details,
    originalName: file.originalname,
    storedName: file.filename,
    mimeType: file.mimetype,
    size: file.size,
  });
}

export async function deleteFile(fileId) {
  const file = fileId && (await StoredFile.findByIdAndDelete(fileId));
  if (file) await fs.rm(path.join(privateDir, path.basename(file.storedName)), { force: true });
}

// The access rule for every private file. Changing the id in the URL does not help,
// because this check runs for each download.
export async function canOpenFile(user, file) {
  if (sameId(file.owner, user)) return true;

  if (file.purpose === 'material' || file.purpose === 'assignment') {
    const course = await Course.findById(file.course);
    if (!course) return false;
    if (canManageCourse(user, course)) return true;
    return user.role === 'student' && Boolean(await findEnrollment(user._id, course._id));
  }
  if (file.purpose === 'submission') {
    const course = await Course.findById(file.course);
    // A replaced draft is not linked to a submission any more, so it stays hidden.
    return Boolean(course && canManageCourse(user, course) && (await Submission.exists({ file: file._id })));
  }
  if (file.purpose === 'chat') {
    // Only the two people in the chat. Not even the admin can open chat files.
    const chat = await Conversation.findById(file.conversation);
    return Boolean(chat && (sameId(chat.student, user) || sameId(chat.trainer, user)));
  }
  if (file.purpose === 'report') {
    const application = await Application.findById(file.application).populate('internship');
    return Boolean(application && canManageInternship(user, application.internship));
  }
  if (file.purpose === 'resume') {
    if (user.role === 'admin') return true;
    if (user.role !== 'trainer') return false;
    const applications = await Application.find({ resume: file._id }).populate('internship');
    return applications.some((item) => canManageInternship(user, item.internship)) || canChat(file.owner, user._id);
  }
  return false;
}
