// Reads the .env file once and gives clean values to the rest of the app.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const serverDir = path.join(here, '..');
dotenv.config({ path: path.join(serverDir, '.env'), quiet: true });

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  port: Number(process.env.PORT) || 5000,
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  mongoUri: isTest ? process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/laplearn_test' : process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET || (isTest ? 'test-secret-only-for-automatic-tests' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  maxFileMb: Number(process.env.MAX_FILE_MB) || 20,
  uploadDir: path.resolve(serverDir, process.env.UPLOAD_DIR || 'uploads'),
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  ai: {
    key: process.env.AI_API_KEY || '',
    baseUrl: (process.env.AI_BASE_URL || '').replace(/\/$/, ''),
    model: process.env.AI_MODEL || '',
    dailyLimit: Number(process.env.AI_DAILY_LIMIT) || 20,
  },
};

// AI features are shown only when all three values are present.
export const aiEnabled = () => Boolean(env.ai.key && env.ai.baseUrl && env.ai.model);

// Stop early with a clear message when an important setting is missing.
export function checkEnv() {
  const problems = [];
  if (!env.mongoUri) problems.push('MONGO_URI is missing.');
  if (!env.jwtSecret || env.jwtSecret === 'change_this_to_a_long_random_text') {
    problems.push('JWT_SECRET is missing or still has the example value.');
  }
  if (problems.length) {
    console.error('\nLapLearn cannot start. Please check server/.env:');
    problems.forEach((text) => console.error(' - ' + text));
    console.error('Tip: copy server/.env.example to server/.env first.\n');
    process.exit(1);
  }
}
