import { Router } from 'express';
import { z } from 'zod';
import * as site from '../controllers/public.controller.js';
import { optionalUser } from '../middleware/auth.js';
import { formLimit } from '../middleware/limits.js';
import { text, validate } from '../middleware/validate.js';
import { email } from './auth.routes.js';

const router = Router();

router.get('/public/home', site.home);
router.get('/public/site', site.siteInfo);
router.get('/public/courses', site.listCourses);
router.get('/public/courses/:id', optionalUser, site.courseDetails);
router.get('/public/internships', site.listInternships);
router.get('/public/internships/:id', optionalUser, site.internshipDetails);
router.get('/public/trainers', site.listTrainers);
router.get('/public/verify/:code', site.verifyCertificate);
router.post('/public/contact', formLimit, validate(z.object({ name: text(80, 2), email, subject: text(120, 3), message: text(3000, 10) })), site.sendContact);

export default router;
