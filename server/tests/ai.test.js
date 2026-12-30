// The AI helper is tested with a small fake AI server, so no key and no internet are needed.
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { api, enroll, makeCourse, makeUser, start, stop } from './helpers.js';

const { env } = await import('../config/env.js');
let trainer, student, outsider, course, fakeAi, reply;
before(async () => {
  await start();
  Object.assign(env.ai, { key: '', baseUrl: '', model: '' });
  [trainer, student, outsider] = await Promise.all(['trainer', 'student', 'student'].map((role) => makeUser(role)));
  course = await makeCourse(trainer);
  await enroll(student, course);
  fakeAi = http.createServer((req, res) => res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }] })));
  await new Promise((resolve) => fakeAi.listen(0, resolve));
});
after(async () => {
  fakeAi.close();
  await stop();
});

const ask = (user, question = 'What are closures?') => user.post(`/api/ai/courses/${course.id}/ask`).send({ question });

test('without a key the AI is off and the rest works', async () => {
  assert.equal((await api.get('/api/public/site')).body.aiEnabled, false);
  assert.equal((await ask(student)).status, 404);
  assert.equal((await student.get(`/api/courses/${course.id}`)).status, 200);
});

test('answers show the lesson, and the daily limit works', async () => {
  Object.assign(env.ai, { key: 'test', baseUrl: `http://localhost:${fakeAi.address().port}`, model: 'fake', dailyLimit: 2 });
  reply = { answer: 'A closure remembers values.', lessons: [1] };
  const { body } = await ask(student);
  assert.equal(body.sources.length, 1);
  assert.match(body.sources[0].title, /Lesson/);
  assert.equal((await ask(outsider)).status, 403);
  assert.equal((await ask(student)).status, 200);
  assert.equal((await ask(student)).status, 429);
});

test('AI summary and quiz stay drafts until the trainer publishes them', async () => {
  const lesson = course.lessons[0]._id;
  await trainer.put(`/api/lessons/${lesson}`).send({ title: 'Closures', content: 'Closures keep values. '.repeat(10) });
  reply = { summary: 'Point one\nPoint two' };
  assert.equal((await trainer.post(`/api/ai/lessons/${lesson}/summary`)).body.summaryPublished, false);
  assert.equal((await student.get(`/api/lessons/${lesson}`)).body.lesson.summary, '');
  reply = { questions: [{ text: 'Good one?', options: ['a', 'b'], correct: 0 }, { text: 'Broken', options: ['a'], correct: 5 }] };
  const { body } = await trainer.post(`/api/ai/lessons/${lesson}/quiz`);
  assert.equal(body.published, false);
  assert.equal(body.questions.length, 1);
  assert.equal((await student.get(`/api/quizzes?course=${course.id}`)).body.length, 0);
});
