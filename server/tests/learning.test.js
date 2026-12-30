// Submissions, quizzes, progress and certificates
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { api, enroll, makeCourse, makeUser, models, PDF, start, stop } from './helpers.js';

let trainer, otherTrainer, student, classmate, outsider, course;
before(async () => {
  await start();
  [trainer, otherTrainer, student, classmate, outsider] = await Promise.all(['trainer', 'trainer', 'student', 'student', 'student'].map((role) => makeUser(role)));
  course = await makeCourse(trainer);
  await enroll(student, course);
  await enroll(classmate, course);
});
after(stop);

const makeAssignment = (hours) => models.Assignment.create({ course: course.id, title: 'Task', instructions: 'Do it', dueAt: new Date(Date.now() + hours * 3600000), maxMarks: 10, passMarks: 4 });

test('submissions: private files, resubmission and grading', async () => {
  const assignment = await makeAssignment(1);
  const url = `/api/assignments/${assignment._id}/submit`;
  assert.equal((await outsider.post(url).field('text', 'hi')).status, 403);
  assert.equal((await student.post(url).field('text', '')).status, 400);

  const first = await student.post(url).attach('file', PDF, 'work.pdf');
  assert.equal(first.status, 201);
  const file = `/api/files/${first.body.file}`;
  assert.equal((await student.get(file)).status, 200);
  assert.equal((await trainer.get(file)).status, 200);
  assert.equal((await classmate.get(file)).status, 403);
  assert.equal((await otherTrainer.get(file)).status, 403);

  assert.equal((await student.post(url).field('text', 'Second version')).status, 201);
  assert.equal(await models.Submission.countDocuments({ assignment: assignment._id }), 1);

  const grade = `/api/submissions/${first.body._id}/grade`;
  assert.equal((await student.put(grade).send({ action: 'grade', marks: 10 })).status, 403);
  assert.equal((await otherTrainer.put(grade).send({ action: 'grade', marks: 10 })).status, 403);
  assert.equal((await trainer.put(grade).send({ action: 'grade', marks: 11 })).status, 400);
  assert.equal((await trainer.put(grade).send({ action: 'grade', marks: 8, feedback: 'Good' })).body.passed, true);
  assert.equal((await classmate.get(`/api/assignments/${assignment._id}/submissions`)).status, 403);
});

test('late work gets a label, and resubmission after the deadline needs the trainer', async () => {
  const assignment = await makeAssignment(-1);
  const url = `/api/assignments/${assignment._id}/submit`;
  const { body } = await student.post(url).field('text', 'Sorry, late');
  assert.equal(body.isLate, true);
  assert.equal((await student.post(url).field('text', 'Again')).status, 400);
  await trainer.put(`/api/submissions/${body._id}/grade`).send({ action: 'return', feedback: 'Please improve' });
  assert.equal((await student.post(url).field('text', 'Improved')).status, 201);
  await trainer.put(`/api/submissions/${body._id}/grade`).send({ action: 'grade', marks: 5 });
});

test('quiz: answers stay on the server, limits are checked there', async () => {
  const questions = [
    { text: 'One plus one?', options: ['1', '2'], correct: 1, explanation: 'secret-reason' },
    { text: 'Two plus two?', options: ['4', '5'], correct: 0 },
  ];
  const { body: quiz } = await trainer.post('/api/quizzes').send({ course: course.id, title: 'Maths', timeLimitMin: 5, attemptLimit: 2, passPercent: 60, questions });
  assert.equal((await student.post(`/api/quizzes/${quiz._id}/start`)).status, 404); // not published
  await trainer.put(`/api/quizzes/${quiz._id}/publish`).send({ published: true });
  assert.equal((await outsider.post(`/api/quizzes/${quiz._id}/start`)).status, 403);

  const list = await student.get(`/api/quizzes?course=${course.id}`);
  const started = await student.post(`/api/quizzes/${quiz._id}/start`);
  for (const { body } of [list, started]) assert.ok(!/correct|secret-reason/.test(JSON.stringify(body)));
  assert.equal((await student.get(`/api/attempts/${started.body.attemptId}`)).status, 403); // still running
  assert.equal((await student.post(`/api/quizzes/${quiz._id}/start`)).body.attemptId, started.body.attemptId); // same attempt

  const submit = `/api/attempts/${started.body.attemptId}/submit`;
  assert.equal((await classmate.post(submit).send({ answers: [1, 0] })).status, 404);
  assert.equal((await student.post(submit).send({ answers: [1, 1] })).body.percent, 50);
  assert.equal((await student.post(submit).send({ answers: [1, 0] })).status, 400); // only once
  const review = await student.get(`/api/attempts/${started.body.attemptId}`);
  assert.equal(review.body.showAnswers, false); // one attempt is left
  assert.ok(!/"correct"|secret-reason/.test(JSON.stringify(review.body)));
  assert.equal((await classmate.get(`/api/attempts/${started.body.attemptId}`)).status, 403);

  // Second attempt: move the end time into the past
  const second = await student.post(`/api/quizzes/${quiz._id}/start`);
  await models.QuizAttempt.updateOne({ _id: second.body.attemptId }, { expiresAt: new Date(Date.now() - 60000) });
  assert.equal((await student.post(`/api/attempts/${second.body.attemptId}/submit`).send({ answers: [1, 0] })).status, 400);
  assert.equal((await models.QuizAttempt.findById(second.body.attemptId)).status, 'expired');
  assert.equal((await student.post(`/api/quizzes/${quiz._id}/start`)).status, 403); // no attempts left
  const last = await student.get(`/api/attempts/${second.body.attemptId}`);
  assert.equal(last.body.questions[0].correct, 1);
  const locked = await trainer.put(`/api/quizzes/${quiz._id}`).send({ course: course.id, title: 'Maths', timeLimitMin: 5, attemptLimit: 2, passPercent: 60, questions: [questions[1]] });
  assert.equal(locked.status, 400);
});

test('progress: laps, percentage, and points only once', async () => {
  const mark = (lesson, completed) => student.put(`/api/lessons/${lesson._id}/complete`).send({ completed });
  const first = await mark(course.lessons[0], true);
  assert.equal(first.body.lapFinished, true);
  assert.equal(first.body.progress.percent, 50);
  assert.equal(first.body.xp, 10);
  await mark(course.lessons[0], false);
  assert.equal((await mark(course.lessons[0], true)).body.xp, 0);
  assert.equal((await outsider.put(`/api/lessons/${course.lessons[0]._id}/complete`).send({ completed: true })).status, 403);
});

test('certificate: rules, claim, PDF, public page and cancel', async () => {
  const claim = () => student.post(`/api/certificates/course/${course.id}/claim`);
  assert.match((await claim()).body.message, /Complete all laps/);
  assert.equal((await student.post(`/api/courses/${course.id}/review`).send({ courseRating: 5, trainerRating: 5 })).status, 403);

  await student.put(`/api/lessons/${course.lessons[1]._id}/complete`).send({ completed: true });
  const session = await models.LiveSession.create({ course: course.id, batch: course.batch._id, title: 'S', startAt: new Date(), durationMin: 9, link: 'https://a.bc' });
  await models.Attendance.create({ session: session._id, course: course.id, student: student.id, status: 'absent' });
  assert.match((await claim()).body.message, /attendance/);
  await models.Attendance.updateMany({}, { status: 'present' });

  const { status, body } = await claim();
  assert.equal(status, 201);
  assert.equal((await claim()).body.certificateId, body.certificateId); // never two certificates

  const pdf = await student.get(`/api/certificates/${body._id}/pdf`);
  assert.equal(pdf.headers['content-type'], 'application/pdf');
  assert.equal(pdf.body.subarray(0, 4).toString(), '%PDF');
  assert.equal((await classmate.get(`/api/certificates/${body._id}/pdf`)).status, 403);

  const check = await api.get(`/api/public/verify/${body.certificateId}`);
  assert.deepEqual(Object.keys(check.body).sort(), ['course', 'date', 'name']);
  assert.equal((await api.get('/api/public/verify/LAP-2000-NOTHING1')).status, 404);

  assert.equal((await student.post(`/api/courses/${course.id}/review`).send({ courseRating: 4, trainerRating: 5 })).status, 201);
  assert.equal((await models.Course.findById(course.id)).ratingAverage, 4);

  const admin = await makeUser('admin');
  assert.equal((await trainer.put(`/api/certificates/${body._id}/revoked`).send({ revoked: true })).status, 403);
  await admin.put(`/api/certificates/${body._id}/revoked`).send({ revoked: true });
  assert.equal((await api.get(`/api/public/verify/${body.certificateId}`)).status, 410);
});
