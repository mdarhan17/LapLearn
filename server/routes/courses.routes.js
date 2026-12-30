import { Router } from 'express';
import { z } from 'zod';
import * as courses from '../controllers/courses.controller.js';
import * as enrollments from '../controllers/enrollments.controller.js';
import * as learning from '../controllers/learning.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { uploadFile, uploadImage } from '../middleware/upload.js';
import { date, id, list, number, optionalLink, optionalText, text, validate, yesNo } from '../middleware/validate.js';
import { CATEGORIES, LEVELS } from '../models/Course.js';

const router = Router();
const staff = [protect, allow('admin', 'trainer')];
const student = [protect, allow('student')];
const admin = [protect, allow('admin')];

// Courses
const courseFields = z.object({
  title: text(120, 3),
  description: text(5000, 10),
  category: z.enum(CATEGORIES, 'Choose a category'),
  level: z.enum(LEVELS, 'Choose a level'),
  duration: text(40),
  fee: number(0, 1000000),
  trainer: id.optional(),
  syllabus: list.optional(),
  minAttendance: number(0, 100).optional(),
  requireAssignments: yesNo.optional(),
  requireQuizzes: yesNo.optional(),
});
router.get('/courses', protect, courses.myCourses);
router.post('/courses', staff, validate(courseFields), courses.createCourse);
router.get('/courses/:id', protect, courses.courseRoom);
router.put('/courses/:id', staff, validate(courseFields), courses.updateCourse);
router.put('/courses/:id/status', staff, validate(z.object({ status: z.enum(['draft', 'published', 'archived']) })), courses.setCourseStatus);
router.post('/courses/:id/thumbnail', staff, uploadImage, courses.setThumbnail);
router.get('/courses/:id/students', staff, courses.courseStudents);

// Laps and lessons
const title = validate(z.object({ title: text(120, 2) }));
const move = validate(z.object({ direction: z.enum(['up', 'down']) }));
const lessonFields = z.object({
  title: text(160, 2),
  content: optionalText(40000),
  videoUrl: optionalLink,
  minutes: number(1, 600).optional(),
  summary: optionalText(4000),
  summaryPublished: z.boolean().optional(),
});
router.post('/courses/:id/laps', staff, title, courses.addLap);
router.put('/laps/:lapId', staff, title, courses.updateLap);
router.put('/laps/:lapId/move', staff, move, courses.moveLap);
router.delete('/laps/:lapId', staff, courses.deleteLap);
router.post('/laps/:lapId/lessons', staff, validate(lessonFields), courses.addLesson);
router.get('/lessons/:lessonId', protect, courses.readLesson);
router.put('/lessons/:lessonId', staff, validate(lessonFields), courses.updateLesson);
router.put('/lessons/:lessonId/move', staff, move, courses.moveLesson);
router.delete('/lessons/:lessonId', staff, courses.deleteLesson);
router.post('/lessons/:lessonId/materials', staff, uploadFile, validate(z.object({ title: optionalText(160), url: optionalLink })), courses.addMaterial);
router.delete('/lessons/:lessonId/materials/:materialId', staff, courses.deleteMaterial);

// Batches
const batchFields = validate(z.object({ name: text(80, 2), startDate: date, endDate: date, timing: text(80), seatLimit: number(1, 1000) }));
router.get('/courses/:id/batches', protect, courses.listBatches);
router.post('/courses/:id/batches', staff, batchFields, courses.addBatch);
router.put('/batches/:batchId', staff, batchFields, courses.updateBatch);
router.delete('/batches/:batchId', staff, courses.deleteBatch);

// Enrollment: students ask, the admin decides
router.post('/enrollments', student, validate(z.object({ batch: id })), enrollments.requestEnrollment);
router.delete('/enrollments/:id', student, enrollments.cancelRequest);
router.get('/enrollments', admin, enrollments.listEnrollments);
router.put('/enrollments/:id/approve', admin, enrollments.approveEnrollment);
router.put('/enrollments/:id/reject', admin, validate(z.object({ reason: optionalText(300) })), enrollments.rejectEnrollment);

// Progress, notes, certificate rules, reviews
router.put('/lessons/:lessonId/complete', student, validate(z.object({ completed: z.boolean() })), learning.markLesson);
router.put('/lessons/:lessonId/note', student, validate(z.object({ note: z.string().max(5000) })), learning.saveNote);
router.get('/courses/:id/certificate-rules', student, learning.certificateRules);
router.post('/courses/:id/review', student, validate(z.object({ courseRating: number(1, 5), trainerRating: number(1, 5), comment: optionalText(600) })), learning.addReview);

export default router;
