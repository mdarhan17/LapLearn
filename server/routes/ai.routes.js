import { Router } from 'express';
import { z } from 'zod';
import * as ai from '../controllers/ai.controller.js';
import { allow, protect } from '../middleware/auth.js';
import { text, validate } from '../middleware/validate.js';

const router = Router();
router.post('/ai/courses/:courseId/ask', protect, validate(z.object({ question: text(600, 5) })), ai.ask);
router.post('/ai/lessons/:lessonId/summary', protect, allow('admin', 'trainer'), ai.draftSummary);
router.post('/ai/lessons/:lessonId/quiz', protect, allow('admin', 'trainer'), ai.draftQuiz);

export default router;
