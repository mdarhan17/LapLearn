// Chat rules shared by the socket and the normal API.
import { Conversation, Message } from '../models/index.js';
import { getIo } from '../sockets/io.js';
import { canChat } from './access.js';
import { saveFile } from './files.js';
import { sameId } from './helpers.js';
import HttpError from './HttpError.js';
import { notify } from './notify.js';

// Loads a conversation only for its two members. Runs for every message.
export async function openConversation(user, conversationId, { toSend = false } = {}) {
  if (!/^[a-f\d]{24}$/i.test(String(conversationId))) throw new HttpError(400, 'Invalid conversation.');
  const chat = await Conversation.findById(conversationId);
  if (!chat) throw new HttpError(404, 'Conversation not found.');
  if (!sameId(chat.student, user) && !sameId(chat.trainer, user)) throw new HttpError(403, 'This chat belongs to someone else.');
  // To send, the student must still be in a course or internship of this trainer.
  if (toSend && !(await canChat(chat.student, chat.trainer))) throw new HttpError(403, 'You can message only trainers of courses or internships you joined.');
  return chat;
}

export async function saveMessage(chat, sender, { text = '', upload }) {
  const cleanText = String(text).trim().slice(0, 3000);
  if (!cleanText && !upload) throw new HttpError(400, 'Write a message first.');

  const file = await saveFile(upload, { owner: sender._id, purpose: 'chat', conversation: chat._id });
  const message = await Message.create({ conversation: chat._id, sender: sender._id, text: cleanText, file: file?._id });
  await message.populate('file', 'originalName size mimeType');
  await Conversation.updateOne({ _id: chat._id }, { lastText: cleanText || `File: ${file.originalName}`, lastAt: message.createdAt });

  const receiver = sameId(chat.student, sender) ? chat.trainer : chat.student;
  getIo()?.to(`user:${receiver}`).to(`user:${sender._id}`).emit('chat:message', message);

  // One notification for a group of unread messages, not one for each message.
  const unread = await Message.countDocuments({ conversation: chat._id, sender: sender._id, seenAt: null });
  if (unread === 1) {
    await notify(receiver, { type: 'message', title: `New message from ${sender.name}`, text: (cleanText || file.originalName).slice(0, 80), link: `/app/chat/${chat._id}` });
  }
  return message;
}

export async function markSeen(chat, user) {
  const seenAt = new Date();
  const result = await Message.updateMany({ conversation: chat._id, sender: { $ne: user._id }, seenAt: null }, { seenAt });
  if (result.modifiedCount) {
    const sender = sameId(chat.student, user) ? chat.trainer : chat.student;
    getIo()?.to(`user:${sender}`).emit('chat:seen', { conversationId: String(chat._id), seenAt });
  }
}
