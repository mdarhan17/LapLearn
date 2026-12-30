import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { api, makeUser, models, PASSWORD, start, stop } from './helpers.js';

before(start);
after(stop);

const register = (email, extra) => api.post('/api/auth/register').send({ name: 'New User', email, password: PASSWORD, ...extra });

test('two first registrations at the same time create only one admin', async () => {
  const results = await Promise.all([register('one@test.dev'), register('two@test.dev')]);
  assert.deepEqual(results.map((r) => r.status), [201, 201]);
  assert.deepEqual(results.map((r) => r.body.user.role).sort(), ['admin', 'student']);
});

test('later registrations are students, even when they ask for another role', async () => {
  const { body } = await register('three@test.dev', { role: 'admin', isOwner: true });
  assert.equal(body.user.role, 'student');
  assert.equal(body.user.password, undefined);
});

test('the same email cannot register twice', async () => {
  assert.equal((await register('ONE@test.dev')).status, 409);
});

test('bad data gets status 400 with field messages', async () => {
  const { status, body } = await register('not-an-email', { password: 'short' });
  assert.equal(status, 400);
  assert.ok(body.fields.email && body.fields.password);
});

test('the password is saved as a hash', async () => {
  const user = await models.User.findOne({ email: 'one@test.dev' }).select('+password');
  assert.match(user.password, /^\$2/);
});

test('login works, and wrong data gives the same answer for all cases', async () => {
  assert.equal((await api.post('/api/auth/login').send({ email: 'one@test.dev', password: PASSWORD })).status, 200);
  const wrong = await api.post('/api/auth/login').send({ email: 'one@test.dev', password: 'Wrong1234' });
  const unknown = await api.post('/api/auth/login').send({ email: 'nobody@test.dev', password: 'Wrong1234' });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('database operators in the login form are rejected', async () => {
  assert.equal((await api.post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } })).status, 400);
});

test('too many wrong passwords are blocked', async () => {
  let last;
  for (let i = 0; i < 9; i += 1) last = await api.post('/api/auth/login').send({ email: 'two@test.dev', password: 'Wrong1234' });
  assert.equal(last.status, 429);
});

test('protected routes need a valid token', async () => {
  assert.equal((await api.get('/api/dashboard')).status, 401);
  assert.equal((await api.get('/api/dashboard').set('Authorization', 'Bearer abc')).status, 401);
});

test('changing the password stops the old token', async () => {
  const user = await makeUser('student');
  assert.equal((await user.put('/api/auth/password').send({ currentPassword: 'Wrong1234', newPassword: 'Another123' })).status, 400);
  const { status, body } = await user.put('/api/auth/password').send({ currentPassword: PASSWORD, newPassword: 'Another123' });
  assert.equal(status, 200);
  assert.equal((await user.get('/api/auth/me')).status, 401);
  assert.equal((await api.get('/api/auth/me').set('Authorization', `Bearer ${body.token}`)).status, 200);
});

test('a deactivated user is logged out and cannot log in', async () => {
  const admin = await makeUser('admin');
  const student = await makeUser('student');
  assert.equal((await admin.put(`/api/admin/users/${student.id}/active`).send({ isActive: false })).status, 200);
  assert.ok([401, 403].includes((await student.get('/api/dashboard')).status));
  assert.equal((await api.post('/api/auth/login').send({ email: student.email, password: PASSWORD })).status, 403);
});

test('the first admin cannot be deactivated by another admin', async () => {
  const admin = await makeUser('admin');
  const owner = await models.User.findOne({ isOwner: true });
  assert.equal((await admin.put(`/api/admin/users/${owner._id}/active`).send({ isActive: false })).status, 403);
});
