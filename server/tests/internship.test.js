import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { api, makeUser, models, PDF, start, stop } from './helpers.js';

let trainer, otherTrainer, student, other, internship;
before(async () => {
  await start();
  [trainer, otherTrainer, student, other] = await Promise.all(['trainer', 'trainer', 'student', 'student'].map((role) => makeUser(role)));
  const data = { title: 'Web intern', domain: 'Web', description: 'Work on a real project', durationWeeks: 8, mode: 'online', payType: 'unpaid', seats: 1, lastDate: new Date(Date.now() + 9e8), status: 'open' };
  internship = (await trainer.post('/api/internships').send(data)).body;
});
after(stop);

const apply = (user) => user.post(`/api/internships/${internship._id}/apply`).field('note', 'I want to learn a lot').attach('file', PDF, 'resume.pdf');

test('the complete internship path, from application to certificate', async () => {
  const { body: application } = await apply(student);
  assert.equal((await apply(student)).status, 409);
  const url = `/api/applications/${application._id}`;
  const setStatus = (status, user = trainer) => user.put(`${url}/status`).send({ status });

  // Privacy
  assert.equal((await other.get(url)).status, 403);
  assert.equal((await otherTrainer.get(url)).status, 403);
  assert.equal((await other.get(`/api/files/${application.resume}`)).status, 403);
  assert.equal((await otherTrainer.get(`/api/files/${application.resume}`)).status, 403);
  assert.equal((await trainer.get(`/api/files/${application.resume}`)).status, 200);

  // Status order
  assert.equal((await setStatus('Selected', student)).status, 403);
  assert.equal((await setStatus('Completed')).status, 400);
  assert.equal((await student.get(`${url}/offer-letter`)).status, 400);
  assert.equal((await setStatus('Shortlisted')).status, 200);
  assert.equal((await setStatus('Selected')).status, 200);
  assert.equal((await student.get(`${url}/offer-letter`)).headers['content-type'], 'application/pdf');

  // Seats
  const second = (await apply(other)).body;
  assert.equal((await trainer.put(`/api/applications/${second._id}/status`).send({ status: 'Selected' })).status, 409);

  // Work
  await setStatus('Ongoing');
  const task = (await trainer.post(`${url}/tasks`).send({ kind: 'task', title: 'First task', dueAt: new Date() })).body;
  assert.equal((await other.put(`/api/tasks/${task._id}/submit`).send({ workNote: 'x' })).status, 403);
  assert.equal((await student.put(`/api/tasks/${task._id}/submit`).send({ workLink: 'https://github.com/a/b' })).body.status, 'submitted');
  assert.equal((await trainer.put(`/api/tasks/${task._id}/review`).send({ status: 'approved' })).body.status, 'approved');
  const log = (await student.post(`${url}/logs`).send({ period: 'daily', date: new Date(), hours: 4, text: 'Built the first page' })).body;
  assert.equal((await trainer.put(`/api/logs/${log._id}/comment`).send({ mentorComment: 'Nice' })).body.reviewed, true);

  // Completion needs the report and the evaluation
  assert.match((await setStatus('Completed')).body.message, /report/);
  await student.post(`${url}/report`).attach('file', PDF, 'report.pdf');
  assert.match((await setStatus('Completed')).body.message, /evaluation/);
  await trainer.put(`${url}/evaluation`).send({ score: 90, evaluation: 'Very good work' });
  assert.equal((await setStatus('Completed')).status, 200);
  const certificate = await models.Certificate.findOne({ student: student.id, type: 'internship' });
  assert.equal((await api.get(`/api/public/verify/${certificate.certificateId}`)).status, 200);
});
