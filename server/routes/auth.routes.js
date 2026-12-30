import { Router } from 'express';
import { z } from 'zod';
import * as auth from '../controllers/auth.controller.js';
import * as profile from '../controllers/profile.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { formLimit, loginLimit } from '../middleware/limits.js';
import { uploadImage, uploadResume } from '../middleware/upload.js';
import { list, optionalLink, optionalText, text, validate } from '../middleware/validate.js';
import { NOTIFICATION_TYPES } from '../models/User.js';

const email = z.string().trim().toLowerCase().max(120).pipe(z.email('Enter a valid email'));
export const password = z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters').regex(/[a-zA-Z]/, 'Add at least one letter').regex(/\d/, 'Add at least one number');

const router = Router();

router.post('/auth/register', formLimit, validate(z.object({ name: text(80, 2), email, password, college: optionalText(120) })), auth.register);
router.post('/auth/login', loginLimit, validate(z.object({ email, password: text(72) })), auth.login);
router.get('/auth/me', protect, auth.me);
router.put('/auth/password', protect, validate(z.object({ currentPassword: text(72), newPassword: password })), auth.changePassword);

const profileFields = z.object({
  name: text(80, 2).optional(),
  phone: z.string().trim().regex(/^$|^[+\d][\d\s-]{6,17}$/, 'Enter a valid phone number').optional(),
  bio: optionalText(600),
  college: optionalText(120),
  department: optionalText(80),
  year: optionalText(20),
  usn: optionalText(40),
  expertise: optionalText(160),
  skills: list.optional(),
  linkedin: optionalLink,
  github: optionalLink,
  mutedNotifications: z.array(z.enum(NOTIFICATION_TYPES)).optional(),
  showOnLeaderboard: z.boolean().optional(),
});
router.put('/profile', protect, validate(profileFields), profile.updateProfile);
router.post('/profile/photo', protect, uploadImage, profile.updatePhoto);
router.post('/profile/resume', protect, allow('student'), uploadResume, profile.updateResume);
router.post('/profile/saved-courses/:courseId', protect, allow('student'), profile.toggleSavedCourse);
router.get('/achievements', protect, allow('student'), profile.achievements);
router.get('/leaderboard', protect, profile.leaderboard);

export default router;
export { email };
