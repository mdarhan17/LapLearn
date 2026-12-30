import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io } from 'socket.io-client';
import { enroll, makeCourse, makeUser, models, PDF, start, stop } from './helpers.js';

let address, admin, trainer, otherTrainer, student, outsider, chat;
const sockets = [];
before(async () => {
  address = await start();
  [admin, trainer, otherTrainer, student, outsider] = await Promise.all(['admin', 'trainer', 'trainer', 'student', 'student'].map((role) => makeUser(role)));
  await enroll(student, await makeCourse(trainer));
});
after(async () => {
  sockets.forEach((socket) => socket.disconnect());
  await stop();
});

const connect = (token) =>
  new Promise((resolve, reject) => {
    const socket = io(address, { auth: { token }, transports: ['websocket'], forceNew: true, reconnection: false });
    sockets.push(socket);
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });
const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));

test('students can start a chat only with their own trainers', async () => {
  assert.equal((await student.post('/api/chats').send({ user: otherTrainer.id })).status, 403);
  assert.equal((await outsider.post('/api/chats').send({ user: trainer.id })).status, 403);
  assert.equal((await student.post('/api/chats').send({ user: outsider.id })).status, 403);
  assert.equal((await trainer.post('/api/chats').send({ user: outsider.id })).status, 403);
  const { status, body } = await student.post('/api/chats').send({ user: trainer.id });
  assert.equal(status, 201);
  chat = body;
});

test('nobody else can read the chat, not even the admin', async () => {
  const url = `/api/chats/${chat._id}/messages`;
  for (const user of [outsider, otherTrainer, admin]) assert.equal((await user.get(url)).status, 403);
  assert.equal((await outsider.post(url).field('text', 'hi')).status, 403);
});

test('a socket needs a valid token', async () => {
  await assert.rejects(connect('wrong'));
});

test('real-time message, typing, seen and online status', async () => {
  const teacher = await connect(trainer.token);
  const online = once(teacher, 'chat:presence');
  const pupil = await connect(student.token);
  assert.deepEqual(await online, { userId: student.id, online: true });

  const typing = once(teacher, 'chat:typing');
  await pupil.emitWithAck('chat:typing', { conversationId: chat._id, typing: true });
  assert.equal((await typing).typing, true);

  const incoming = once(teacher, 'chat:message');
  const sent = await pupil.emitWithAck('chat:send', { conversationId: chat._id, text: 'Hello!' });
  assert.equal(sent.ok, true);
  assert.equal((await incoming).text, 'Hello!');
  assert.equal((await trainer.get('/api/chats/unread')).body.unread, 1);

  const seen = once(pupil, 'chat:seen');
  await teacher.emitWithAck('chat:seen', { conversationId: chat._id });
  assert.equal((await seen).conversationId, chat._id);
  assert.equal((await trainer.get('/api/chats/unread')).body.unread, 0);

  const offline = once(teacher, 'chat:presence');
  pupil.disconnect();
  assert.equal((await offline).online, false);
});

test('every socket message is checked on the server', async () => {
  const stranger = await connect(outsider.token);
  for (const event of ['chat:send', 'chat:typing', 'chat:seen']) {
    assert.equal((await stranger.emitWithAck(event, { conversationId: chat._id, text: 'hack' })).ok, false, event);
  }
  assert.equal((await stranger.emitWithAck('chat:send', { conversationId: { $ne: null }, text: 'x' })).ok, false);

  // Access ends when the student is removed from the course
  const pupil = await connect(student.token);
  await models.Enrollment.updateMany({ student: student.id }, { status: 'rejected' });
  assert.equal((await pupil.emitWithAck('chat:send', { conversationId: chat._id, text: 'Still here?' })).ok, false);
  await models.Enrollment.updateMany({ student: student.id }, { status: 'approved' });
  assert.equal(await models.Message.countDocuments(), 1);
});

test('chat files open only for the two members', async () => {
  const { body } = await student.post(`/api/chats/${chat._id}/messages`).attach('file', PDF, 'photo.pdf');
  const url = `/api/files/${body.file._id}`;
  assert.equal((await trainer.get(url)).status, 200);
  for (const user of [outsider, otherTrainer, admin]) assert.equal((await user.get(url)).status, 403);
});
