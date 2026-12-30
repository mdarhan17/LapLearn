import { Router } from 'express';
import { z } from 'zod';
import * as admin from '../controllers/admin.controller.js';
import { report } from '../controllers/reports.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { optionalText, text, validate } from '../middleware/validate.js';
import { email, password } from './auth.routes.js';

const router = Router();
router.use('/admin', protect, allow('admin')); // every address below is only for the admin

router.get('/admin/users', admin.listUsers);
router.get('/admin/users/:id', admin.userDetails);
router.post('/admin/trainers', validate(z.object({ name: text(80, 2), email, password, expertise: optionalText(160), bio: optionalText(600) })), admin.createTrainer);
router.get('/admin/trainer-options', admin.trainerOptions);
router.put('/admin/users/:id/active', validate(z.object({ isActive: z.boolean() })), admin.setActive);
router.put('/admin/users/:id/password', validate(z.object({ password })), admin.resetPassword);

router.get('/admin/contact-messages', admin.listContactMessages);
router.put('/admin/contact-messages/:id', validate(z.object({ isRead: z.boolean() })), admin.readContactMessage);

router.get('/admin/settings', admin.readSettings);
router.put('/admin/settings', validate(z.object({ supportEmail: email, supportPhone: optionalText(30), address: optionalText(200), registrationOpen: z.boolean() })), admin.saveSettings);

router.get('/admin/reports/:type', report);

export default router;
