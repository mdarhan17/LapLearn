import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { api, enroll, makeCourse, makeUser, models, PDF, start, stop } from './helpers.js';

let admin, trainer, otherTrainer, student, outsider, course;
before(async () => {
  await start();
  [admin, trainer, otherTrainer, student, outsider] = await Promise.all(['admin', 'trainer', 'trainer', 'student', 'student'].map((role) => makeUser(role)));
  course = await makeCourse(trainer);
  await enroll(student, course);
});
after(stop);

test('only the admin can open admin routes', async () => {
  for (const url of ['/api/admin/users', '/api/admin/reports/revenue', '/api/admin/settings', '/api/enrollments']) {
    assert.equal((await student.get(url)).status, 403, url);
    assert.equal((await trainer.get(url)).status, 403, url);
    assert.equal((await admin.get(url)).status, 200, url);
  }
});

test('only the admin can create trainers', async () => {
  const data = { name: 'New Trainer', email: 'new@trainer.dev', password: 'Secret123' };
  assert.equal((await trainer.post('/api/admin/trainers').send(data)).status, 403);
  assert.equal((await admin.post('/api/admin/trainers').send(data)).body.role, 'trainer');
});

test('a trainer manages only own courses', async () => {
  assert.equal((await otherTrainer.post(`/api/courses/${course.id}/laps`).send({ title: 'Hack' })).status, 403);
  assert.equal((await otherTrainer.get(`/api/courses/${course.id}`)).status, 403);
  assert.equal((await otherTrainer.get(`/api/courses/${course.id}/students`)).status, 403);
  assert.equal((await trainer.post(`/api/courses/${course.id}/laps`).send({ title: 'Third lap' })).status, 201);
  assert.equal((await student.post(`/api/courses/${course.id}/laps`).send({ title: 'Hack' })).status, 403);
});

test('a trainer cannot give a course to someone else', async () => {
  const data = { title: 'My course', description: 'Long enough text', category: 'Cloud', level: 'Beginner', duration: '4 weeks', fee: 0, trainer: otherTrainer.id };
  const { body } = await trainer.post('/api/courses').send(data);
  assert.equal(body.trainer, trainer.id);
});

test('lessons are only for enrolled students, the trainer and the admin', async () => {
  const url = `/api/lessons/${course.lessons[0]._id}`;
  assert.equal((await outsider.get(url)).status, 403);
  assert.equal((await otherTrainer.get(url)).status, 403);
  for (const user of [student, trainer, admin]) assert.equal((await user.get(url)).status, 200);
  const page = await api.get(`/api/public/courses/${course.id}`);
  assert.ok(!JSON.stringify(page.body).includes('Private lesson text'));
});

test('study files are private, and wrong file types are refused', async () => {
  const url = `/api/lessons/${course.lessons[0]._id}/materials`;
  const { body } = await trainer.post(url).field('title', 'Notes').attach('file', PDF, 'notes.pdf');
  const file = `/api/files/${body.materials[0].file}`;
  assert.equal((await student.get(file)).status, 200);
  assert.equal((await outsider.get(file)).status, 403);
  assert.equal((await otherTrainer.get(file)).status, 403);
  assert.equal((await api.get(file)).status, 401);
  assert.equal((await trainer.post(url).attach('file', Buffer.from('MZ program'), 'virus.exe')).status, 400);
  assert.equal((await trainer.post(url).attach('file', Buffer.from('MZ program'), 'renamed.pdf')).status, 400);
  // The private folder has no public address
  const { storedName } = await models.StoredFile.findById(body.materials[0].file);
  assert.equal((await api.get(`/uploads/${storedName}`)).status, 404);
  assert.equal((await api.get(`/uploads/..%2fprivate%2f${storedName}`)).status, 404);
});

test('javascript links are refused', async () => {
  const { status } = await trainer.post(`/api/lessons/${course.lessons[0]._id}/materials`).field('url', 'javascript:alert(1)//a.b');
  assert.equal(status, 400);
});

test('live session link stays hidden until 10 minutes before the start', async () => {
  const make = (minutes) => trainer.post('/api/sessions').send({ course: course.id, batch: course.batch._id, title: 'Class', startAt: new Date(Date.now() + minutes * 60000), durationMin: 30, link: 'https://meet.google.com/abc' });
  const later = (await make(60)).body;
  const soon = (await make(8)).body;
  const { body } = await student.get('/api/sessions');
  assert.ok(body.length === 2 && body.every((s) => s.link === undefined));
  assert.equal((await student.post(`/api/sessions/${later._id}/join`)).status, 403);
  assert.equal((await student.post(`/api/sessions/${soon._id}/join`)).body.link, 'https://meet.google.com/abc');
  assert.equal((await outsider.post(`/api/sessions/${soon._id}/join`)).status, 403);
});

test('attendance counts late as attended', async () => {
  const session = await models.LiveSession.create({ course: course.id, batch: course.batch._id, title: 'Old', startAt: new Date(Date.now() - 9e6), durationMin: 30, link: 'https://a.bc' });
  const url = `/api/sessions/${session._id}/attendance`;
  assert.equal((await student.put(url).send({ marks: [{ student: student.id, status: 'present' }] })).status, 403);
  assert.equal((await trainer.put(url).send({ marks: [{ student: student.id, status: 'late' }, { student: outsider.id, status: 'present' }] })).status, 200);
  const { body } = await student.get('/api/attendance/mine');
  assert.equal(body[0].percent, 100);
  assert.equal(await models.Attendance.countDocuments(), 1); // the outsider was ignored
});

test('announcements to everyone are only for the admin', async () => {
  const data = { scope: 'all', title: 'Hello all', text: 'Some news' };
  assert.equal((await trainer.post('/api/announcements').send(data)).status, 403);
  assert.equal((await admin.post('/api/announcements').send(data)).status, 201);
  await trainer.post('/api/announcements').send({ scope: 'course', course: course.id, title: 'Course news', text: 'Only for us' });
  assert.equal((await student.get('/api/announcements')).body.length, 2);
  assert.equal((await outsider.get('/api/announcements')).body.length, 1);
});

test('wrong ids and unknown addresses give clean errors', async () => {
  assert.equal((await admin.get('/api/courses/not-an-id')).status, 400);
  assert.equal((await admin.get('/api/courses/64b000000000000000000000')).status, 404);
  assert.equal((await api.get('/api/nothing')).status, 404);
});

test('every report works as JSON and CSV', async () => {
  for (const type of ['students', 'enrollments', 'attendance', 'quizzes', 'internships', 'revenue']) {
    const { status, body } = await admin.get(`/api/admin/reports/${type}`);
    assert.equal(status, 200, type);
    assert.ok(body.columns.length > 0);
    const csv = await admin.get(`/api/admin/reports/${type}?format=csv`);
    assert.match(csv.headers['content-type'], /text\/csv/);
  }
  await models.User.updateOne({ _id: student.id }, { name: '=1+1' });
  assert.match((await admin.get('/api/admin/reports/students?format=csv')).text, /"'=1\+1"/);
});
