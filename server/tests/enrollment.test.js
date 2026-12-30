import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { makeCourse, makeUser, models, start, stop } from './helpers.js';

let admin, trainer, students, course;
before(async () => {
  await start();
  [admin, trainer] = await Promise.all([makeUser('admin'), makeUser('trainer')]);
  students = await Promise.all([1, 2, 3].map(() => makeUser('student')));
  course = await makeCourse(trainer, { seats: 1, fee: 1000 });
});
after(stop);

test('a student can request only once', async () => {
  const send = () => students[0].post('/api/enrollments').send({ batch: course.batch._id });
  const results = await Promise.all([send(), send()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await students[0].get(`/api/courses/${course.id}`)).status, 403); // still waiting
});

test('approving two requests at the same time never overfills the batch', async () => {
  await students[1].post('/api/enrollments').send({ batch: course.batch._id });
  const list = await models.Enrollment.find();
  assert.equal((await trainer.put(`/api/enrollments/${list[0]._id}/approve`)).status, 403);
  const results = await Promise.all(list.map((e) => admin.put(`/api/enrollments/${e._id}/approve`)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await models.Batch.findById(course.batch._id)).seatsTaken, 1);
  assert.equal(await models.Enrollment.countDocuments({ status: 'approved' }), 1);
});

test('a full batch refuses new requests', async () => {
  assert.equal((await students[2].post('/api/enrollments').send({ batch: course.batch._id })).status, 409);
});

test('payments: balance, receipt, and no overpayment', async () => {
  const payment = await models.Payment.findOne();
  assert.equal(payment.amount, 1000);
  const pay = (amount) => admin.post(`/api/payments/${payment._id}/entries`).send({ amount, method: 'UPI' });
  const { body } = await pay(600);
  assert.equal(body.balance, 400);
  const both = await Promise.all([pay(300), pay(300)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 400]);
  assert.equal((await pay(500)).status, 400);

  const owner = students.find((s) => s.id === String(payment.student));
  const other = students.find((s) => s.id !== String(payment.student));
  const url = `/api/payments/receipts/${body.entries[0].receiptNo}`;
  assert.equal((await owner.get(url)).headers['content-type'], 'application/pdf');
  assert.equal((await other.get(url)).status, 403);
  assert.equal((await owner.post(`/api/payments/${payment._id}/entries`).send({ amount: 1, method: 'Cash' })).status, 403);
});

test('a student who paid cannot be removed', async () => {
  const enrollment = await models.Enrollment.findOne({ status: 'approved' });
  assert.equal((await admin.put(`/api/enrollments/${enrollment._id}/reject`).send({})).status, 400);
});
