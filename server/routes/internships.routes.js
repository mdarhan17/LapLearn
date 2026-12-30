import { Router } from 'express';
import { z } from 'zod';
import * as internships from '../controllers/internships.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { uploadFile, uploadResume } from '../middleware/upload.js';
import { date, id, list, number, optionalLink, optionalText, text, validate } from '../middleware/validate.js';
import { APPLICATION_STATUSES } from '../models/Application.js';

const router = Router();
const staff = [protect, allow('admin', 'trainer')];
const student = [protect, allow('student')];

const fields = validate(z.object({
  title: text(120, 3),
  domain: text(80, 2),
  description: text(5000, 10),
  skills: list.optional(),
  durationWeeks: number(1, 104),
  mode: z.enum(['online', 'offline', 'hybrid']),
  location: optionalText(160),
  payType: z.enum(['stipend', 'fee', 'unpaid']),
  amount: number(0, 1000000).optional(),
  seats: number(1, 1000),
  lastDate: date,
  mentor: id.optional(),
  status: z.enum(['draft', 'open', 'closed']),
}));
router.get('/internships', staff, internships.manageList);
router.post('/internships', staff, fields, internships.createInternship);
router.put('/internships/:id', staff, fields, internships.updateInternship);
router.post('/internships/:id/apply', student, uploadResume, validate(z.object({ note: text(1500, 10) })), internships.apply);

router.get('/applications', protect, internships.listApplications);
router.get('/applications/:id', protect, internships.readApplication);
router.put('/applications/:id/status', staff, validate(z.object({ status: z.enum(APPLICATION_STATUSES), startDate: date.optional() })), internships.setStatus);
router.get('/applications/:id/offer-letter', protect, internships.offerLetter);

// Internship work
router.post('/applications/:id/tasks', staff, validate(z.object({ kind: z.enum(['task', 'project']), title: text(140, 3), description: optionalText(3000), dueAt: date })), internships.addTask);
router.delete('/tasks/:taskId', staff, internships.deleteTask);
router.put('/tasks/:taskId/submit', student, validate(z.object({ workLink: optionalLink, workNote: optionalText(2000) })), internships.submitTask);
router.put('/tasks/:taskId/review', staff, validate(z.object({ status: z.enum(['approved', 'changes']), feedback: optionalText(2000) })), internships.reviewTask);
router.post('/applications/:id/logs', student, validate(z.object({ period: z.enum(['daily', 'weekly']), date, hours: number(0.5, 100), text: text(3000, 10), githubLink: optionalLink })), internships.addLog);
router.put('/logs/:logId/comment', staff, validate(z.object({ mentorComment: text(1500, 2) })), internships.commentLog);
router.post('/applications/:id/report', student, uploadFile, validate(z.object({ githubLink: optionalLink })), internships.submitReport);
router.put('/applications/:id/evaluation', staff, validate(z.object({ score: number(0, 100), evaluation: text(2000, 5) })), internships.evaluate);

export default router;
