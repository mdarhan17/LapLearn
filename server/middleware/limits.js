import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const reply = (message) => (req, res) => res.status(429).json({ message });

// 8 wrong passwords in 15 minutes for one email from one network.
// Students in one college often share a network, so the email is part of the key.
export const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || '').toLowerCase()}`,
  handler: reply('Too many wrong attempts. Please wait 15 minutes and try again.'),
});

// Protects public forms (register, contact) from spam.
export const formLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.isTest ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: reply('Too many requests from this network. Please try again later.'),
});
