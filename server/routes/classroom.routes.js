// Live sessions, attendance, assignments, quizzes, doubts and announcements
import { Router } from 'express';
import { z } from 'zod';
import * as assignments from '../controllers/assignments.controller.js';
import * as community from '../controllers/community.controller.js';
import * as quizzes from '../controllers/quizzes.controller.js';
import * as sessions from '../controllers/sessions.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { uploadFile } from '../middleware/upload.js';
import { date, id, link, number, optionalLink, optionalText, text, validate } from '../middleware/validate.js';

const router = Router();
const staff = [protect, allow('admin', 'trainer')];
const student = [protect, allow('student')];

// Live sessions
const sessionFields = validate(z.object({ course: id, batch: id, title: text(140, 3), startAt: date, durationMin: number(5, 600), link }));
router.get('/sessions', protect, sessions.listSessions);
router.post('/sessions', staff, sessionFields, sessions.createSession);
router.put('/sessions/:id', staff, sessionFields, sessions.updateSession);
router.put('/sessions/:id/cancel', staff, sessions.cancelSession);
router.put('/sessions/:id/recording', staff, validate(z.object({ recordingUrl: optionalLink })), sessions.setRecording);
router.post('/sessions/:id/join', protect, sessions.joinSession);

// Attendance
const marks = z.array(z.object({ student: id, status: z.enum(['present', 'absent', 'late']) })).max(1000);
router.get('/sessions/:id/attendance', staff, sessions.readAttendance);
router.put('/sessions/:id/attendance', staff, validate(z.object({ marks })), sessions.saveAttendance);
router.get('/attendance/mine', student, sessions.myAttendance);

// Assignments
const assignmentFields = validate(z.object({ course: id, title: text(140, 3), instructions: text(5000, 5), dueAt: date, maxMarks: number(1, 1000), passMarks: number(0, 1000) }));
const grade = z.object({ action: z.enum(['grade', 'return']), marks: number(0, 1000).optional(), feedback: optionalText(2000) });
router.get('/assignments', protect, assignments.listAssignments);
router.post('/assignments', staff, uploadFile, assignmentFields, assignments.createAssignment);
router.put('/assignments/:id', staff, uploadFile, assignmentFields, assignments.updateAssignment);
router.delete('/assignments/:id', staff, assignments.deleteAssignment);
router.post('/assignments/:id/submit', student, uploadFile, validate(z.object({ text: optionalText(10000), link: optionalLink })), assignments.submitWork);
router.get('/assignments/:id/submissions', staff, assignments.listSubmissions);
router.put('/submissions/:submissionId/grade', staff, validate(grade), assignments.gradeSubmission);

// Quizzes
const question = z.object({
  text: text(600, 3),
  options: z.array(text(300)).min(2, 'Add at least 2 options').max(6),
  correct: z.number().int().min(0),
  explanation: optionalText(800),
});
const quizFields = validate(z.object({
  course: id,
  title: text(140, 3),
  timeLimitMin: number(1, 180),
  attemptLimit: number(1, 20),
  passPercent: number(0, 100),
  questions: z.array(question).min(1, 'Add at least one question').max(100),
}));
router.get('/quizzes', protect, quizzes.listQuizzes);
router.get('/quizzes/results/mine', student, quizzes.myResults);
router.post('/quizzes', staff, quizFields, quizzes.createQuiz);
router.put('/quizzes/:id', staff, quizFields, quizzes.updateQuiz);
router.put('/quizzes/:id/publish', staff, validate(z.object({ published: z.boolean() })), quizzes.publishQuiz);
router.delete('/quizzes/:id', staff, quizzes.deleteQuiz);
router.get('/quizzes/:id/attempts', staff, quizzes.quizAttempts);
router.post('/quizzes/:id/start', student, quizzes.startQuiz);
router.post('/attempts/:attemptId/submit', student, validate(z.object({ answers: z.array(z.number().int().min(-1).max(10)).max(100) })), quizzes.submitQuiz);
router.get('/attempts/:attemptId', protect, quizzes.attemptResult);

// Doubts
router.get('/doubts', protect, community.listDoubts);
router.post('/doubts', protect, validate(z.object({ course: id, title: text(160, 5), text: optionalText(3000) })), community.askDoubt);
router.post('/doubts/:id/answers', protect, validate(z.object({ text: text(3000, 2) })), community.answerDoubt);
router.put('/doubts/:id/solved', protect, validate(z.object({ solved: z.boolean() })), community.solveDoubt);
router.delete('/doubts/:id', protect, community.deleteDoubt);

// Announcements
router.get('/announcements', protect, community.listAnnouncements);
router.post('/announcements', staff, validate(z.object({ scope: z.enum(['all', 'course', 'batch']), course: id.optional(), batch: id.optional(), title: text(140, 3), text: text(3000, 3) })), community.createAnnouncement);
router.delete('/announcements/:id', staff, community.deleteAnnouncement);

export default router;
