// Shared set-up for all API tests. Uses a separate database that ends with _test.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR = path.join(os.tmpdir(), 'laplearn-test-uploads'); // keeps the real uploads clean
const { env } = await import('../config/env.js');
const { connectDatabase, getDatabaseName } = await import('../config/db.js');
const { default: app } = await import('../app.js');
const { startSockets } = await import('../sockets/chat.js');
export const models = await import('../models/index.js');

export const api = request(app);
export const PASSWORD = 'Secret123';
let server;

export async function start() {
  // The tests delete all data, so they refuse to run on a normal database.
  if (!getDatabaseName(env.mongoUri).endsWith('_test')) throw new Error('TEST_MONGO_URI must use a database name that ends with _test');
  await connectDatabase();
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(models).map((model) => model.init?.()));
  server = http.createServer(app);
  startSockets(server);
  await new Promise((resolve) => server.listen(0, resolve));
  return `http://localhost:${server.address().port}`;
}

export async function stop() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
  setTimeout(() => process.exit(), 200).unref();
}

let count = 0;
// Creates a user directly in the database and logs in.
export async function makeUser(role, extra = {}) {
  count += 1;
  const email = `${role}${count}@test.dev`;
  const user = await models.User.create({ name: `${role} ${count}`, email, role, password: await bcrypt.hash(PASSWORD, 4), ...extra });
  const { body } = await api.post('/api/auth/login').send({ email, password: PASSWORD });
  const auth = (method) => (url) => api[method](url).set('Authorization', `Bearer ${body.token}`);
  return { id: String(user._id), email, token: body.token, get: auth('get'), post: auth('post'), put: auth('put'), delete: auth('delete') };
}

// A published course with 2 laps, 2 lessons and 1 batch
export async function makeCourse(trainer, { seats = 5, fee = 0, ...extra } = {}) {
  const course = await models.Course.create({ title: 'Test course', description: 'A course for tests', category: 'Programming', trainer: trainer.id, status: 'published', fee, ...extra });
  const lessons = [];
  for (const order of [1, 2]) {
    const lap = await models.Lap.create({ course: course._id, title: `Lap ${order}`, order });
    lessons.push(await models.Lesson.create({ course: course._id, lap: lap._id, title: `Lesson ${order}`, content: 'Private lesson text about closures', order: 1 }));
  }
  const batch = await models.Batch.create({ course: course._id, name: 'Batch', startDate: new Date(), endDate: new Date(Date.now() + 9e9), timing: '9 AM', seatLimit: seats });
  return { id: String(course._id), course, lessons, batch };
}

export async function enroll(student, { course, batch }) {
  await models.Batch.updateOne({ _id: batch._id }, { $inc: { seatsTaken: 1 } });
  return models.Enrollment.create({ student: student.id, course: course._id, batch: batch._id, status: 'approved' });
}

export const PDF = Buffer.from('%PDF-1.4 test file');
