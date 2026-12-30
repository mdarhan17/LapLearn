// Dashboard, chat, notifications, files, certificates and payments
import { Router } from 'express';
import { z } from 'zod';
import * as certificates from '../controllers/certificates.controller.js';
import * as chat from '../controllers/chat.controller.js';
import * as dashboards from '../controllers/dashboard.controller.js';
import { openFile } from '../controllers/files.controller.js';
import * as notifications from '../controllers/notifications.controller.js';
import * as payments from '../controllers/payments.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { uploadFile } from '../middleware/upload.js';
import { date, id, number, optionalText, validate } from '../middleware/validate.js';

const router = Router();
const admin = [protect, allow('admin')];
const staff = [protect, allow('admin', 'trainer')];
const student = [protect, allow('student')];
const chatUsers = [protect, allow('student', 'trainer')];

router.get('/dashboard', protect, dashboards.dashboard);
router.get('/calendar', protect, dashboards.calendar);
router.get('/search', protect, dashboards.search);
router.get('/files/:id', protect, openFile);

router.get('/chats', chatUsers, chat.listChats);
router.post('/chats', chatUsers, validate(z.object({ user: id })), chat.startChat);
router.get('/chats/unread', chatUsers, chat.unreadCount);
router.get('/chats/:id/messages', chatUsers, chat.readMessages);
router.post('/chats/:id/messages', chatUsers, uploadFile, validate(z.object({ text: optionalText(3000) })), chat.sendMessage);

router.get('/notifications', protect, notifications.listNotifications);
router.put('/notifications/read-all', protect, notifications.readAll);
router.put('/notifications/:id/read', protect, notifications.readOne);

router.get('/certificates', protect, certificates.listCertificates);
router.post('/certificates/course/:courseId/claim', student, certificates.claim);
router.post('/certificates/course/:courseId/issue', staff, validate(z.object({ student: id })), certificates.issue);
router.get('/certificates/:id/pdf', protect, certificates.downloadCertificate);
router.put('/certificates/:id/revoked', admin, validate(z.object({ revoked: z.boolean() })), certificates.setRevoked);

router.get('/payments', protect, allow('admin', 'student'), payments.listPayments);
router.post('/payments/:id/entries', admin, validate(z.object({
  amount: number(1, 10000000),
  method: z.enum(['Cash', 'UPI', 'Bank transfer', 'Card', 'Cheque']),
  reference: optionalText(80),
  date: date.default(() => new Date()),
})), payments.recordPayment);
router.get('/payments/receipts/:receiptNo', protect, allow('admin', 'student'), payments.receipt);

export default router;
