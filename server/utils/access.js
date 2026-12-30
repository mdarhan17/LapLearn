// All "who may open this?" rules are in this file.
import { Course, Enrollment, Application, Internship } from '../models/index.js';
import HttpError from './HttpError.js';
import { sameId } from './helpers.js';

export const ACTIVE_ENROLLMENT = ['approved', 'completed'];
export const ACTIVE_INTERN = ['Selected', 'Ongoing', 'Completed'];

export const findEnrollment = (studentId, courseId) =>
  Enrollment.findOne({ student: studentId, course: courseId, status: { $in: ACTIVE_ENROLLMENT } });

// Admin and the trainer of the course can manage it.
export const canManageCourse = (user, course) => user.role === 'admin' || (user.role === 'trainer' && sameId(course.trainer, user));

// Loads a course and stops when the user is not its manager.
export async function getManagedCourse(user, courseId) {
  const course = await Course.findById(courseId);
  if (!course) throw new HttpError(404, 'Course not found.');
  if (!canManageCourse(user, course)) throw new HttpError(403, 'You can manage only your own courses.');
  return course;
}

// Loads a course and stops when the user may not look inside it.
export async function getOpenCourse(user, courseId) {
  const course = await Course.findById(courseId);
  if (!course) throw new HttpError(404, 'Course not found.');
  if (canManageCourse(user, course)) return { course, manager: true, enrollment: null };
  const enrollment = user.role === 'student' ? await findEnrollment(user._id, courseId) : null;
  if (!enrollment) throw new HttpError(403, 'Join this course to open its content.');
  return { course, manager: false, enrollment };
}

export const canManageInternship = (user, internship) =>
  user.role === 'admin' || (user.role === 'trainer' && sameId(internship.mentor, user));

// Loads an application for its student, its mentor or the admin.
export async function getApplication(user, applicationId) {
  const application = await Application.findById(applicationId).populate('internship');
  if (!application) throw new HttpError(404, 'Application not found.');
  const manager = canManageInternship(user, application.internship);
  if (!manager && !sameId(application.student, user)) throw new HttpError(403, 'This application belongs to someone else.');
  return { application, manager };
}

// A student and a trainer can chat only when they share a course or an internship.
export async function canChat(studentId, trainerId) {
  const courses = await Course.find({ trainer: trainerId }).distinct('_id');
  if (await Enrollment.exists({ student: studentId, course: { $in: courses }, status: { $in: ACTIVE_ENROLLMENT } })) return true;
  const internships = await Internship.find({ mentor: trainerId }).distinct('_id');
  return Boolean(await Application.exists({ student: studentId, internship: { $in: internships }, status: { $in: ACTIVE_INTERN } }));
}
