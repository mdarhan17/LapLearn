// Creates the Express app. index.js starts it, and the tests use it without a port.
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env, serverDir } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';
import accountRoutes from './routes/account.routes.js';
import adminRoutes from './routes/admin.routes.js';
import aiRoutes from './routes/ai.routes.js';
import authRoutes from './routes/auth.routes.js';
import classroomRoutes from './routes/classroom.routes.js';
import courseRoutes from './routes/courses.routes.js';
import internshipRoutes from './routes/internships.routes.js';
import publicRoutes from './routes/public.routes.js';
import { publicDir } from './utils/files.js';

const app = express();
if (env.isProduction) app.set('trust proxy', 1); // the real visitor address behind Render or Nginx

// Safety headers for the browser
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'blob:'],
        'frame-src': ['https://www.youtube-nocookie.com'],
        'connect-src': ["'self'", 'ws:', 'wss:'],
        'upgrade-insecure-requests': null,
      },
    },
    // YouTube needs to know which site shows the video.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors({ origin: env.clientUrl }));
app.use(express.json({ limit: '1mb' }));

// Only profile photos and course thumbnails are public.
// Private files have no public address. They are sent by /api/files/:id after a check.
app.use('/uploads', express.static(publicDir, { index: false }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', publicRoutes, authRoutes, courseRoutes, classroomRoutes, internshipRoutes, accountRoutes, adminRoutes, aiRoutes);
app.use('/api', notFound);

// After "npm run build" this server also shows the website, so one address is enough.
const clientDist = path.join(serverDir, '..', 'client', 'dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

export default app;
