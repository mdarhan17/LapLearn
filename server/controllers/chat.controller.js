import { Application, Conversation, Course, Enrollment, Internship, Message, User } from '../models/index.js';
import { isOnline } from '../sockets/chat.js';
import { ACTIVE_ENROLLMENT, ACTIVE_INTERN, canChat } from '../utils/access.js';
import { markSeen, openConversation, saveMessage } from '../utils/chat.js';
import { sameId } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';

// People this user is allowed to chat with
async function findContacts(user) {
  if (user.role === 'student') {
    const courses = await Enrollment.find({ student: user._id, status: { $in: ACTIVE_ENROLLMENT } }).distinct('course');
    const internships = await Application.find({ student: user._id, status: { $in: ACTIVE_INTERN } }).distinct('internship');
    return [...(await Course.find({ _id: { $in: courses } }).distinct('trainer')), ...(await Internship.find({ _id: { $in: internships } }).distinct('mentor'))];
  }
  const courses = await Course.find({ trainer: user._id }).distinct('_id');
  const internships = await Internship.find({ mentor: user._id }).distinct('_id');
  return [
    ...(await Enrollment.find({ course: { $in: courses }, status: { $in: ACTIVE_ENROLLMENT } }).distinct('student')),
    ...(await Application.find({ internship: { $in: internships }, status: { $in: ACTIVE_INTERN } }).distinct('student')),
  ];
}

export async function listChats(req, res) {
  const { user } = req;
  const chats = await Conversation.find({ $or: [{ student: user._id }, { trainer: user._id }] }).sort('-lastAt').lean();
  const contactIds = await findContacts(user);
  const partnerIds = chats.map((chat) => (sameId(chat.student, user) ? chat.trainer : chat.student));
  const people = await User.find({ _id: { $in: [...contactIds, ...partnerIds] } }).select('name avatar role expertise lastSeen').lean();
  const person = (id) => {
    const found = people.find((item) => sameId(item, id));
    return found && { ...found, online: isOnline(id) };
  };
  const list = [];
  for (const [index, chat] of chats.entries()) {
    const unread = await Message.countDocuments({ conversation: chat._id, sender: { $ne: user._id }, seenAt: null });
    list.push({ ...chat, partner: person(partnerIds[index]), unread });
  }
  const known = partnerIds.map(String);
  const contacts = [...new Set(contactIds.map(String))].filter((id) => !known.includes(id)).map(person).filter(Boolean);
  res.json({ chats: list.filter((chat) => chat.partner), contacts });
}

export async function startChat(req, res) {
  const other = await User.findById(req.body.user);
  const pair = req.user.role === 'student' ? { student: req.user._id, trainer: other?._id } : { student: other?._id, trainer: req.user._id };
  const rolesOk = other && [req.user.role, other.role].sort().join() === 'student,trainer';
  if (!rolesOk || !(await canChat(pair.student, pair.trainer))) throw new HttpError(403, 'You can message only trainers of courses or internships you joined.');
  const chat = await Conversation.findOneAndUpdate(pair, {}, { upsert: true, returnDocument: 'after' });
  res.status(201).json(chat);
}

export async function readMessages(req, res) {
  const chat = await openConversation(req.user, req.params.id);
  const filter = { conversation: chat._id };
  if (req.query.before) filter.createdAt = { $lt: new Date(req.query.before) }; // older messages
  const messages = await Message.find(filter).sort('-createdAt').limit(40).populate('file', 'originalName size mimeType');
  await markSeen(chat, req.user);
  res.json({ messages: messages.reverse(), hasMore: messages.length === 40 });
}

// The socket sends text messages. This route is used for files, and for text when the socket is offline.
export async function sendMessage(req, res) {
  const chat = await openConversation(req.user, req.params.id, { toSend: true });
  res.status(201).json(await saveMessage(chat, req.user, { text: req.body.text, upload: req.file }));
}

export async function unreadCount(req, res) {
  const chats = await Conversation.find({ $or: [{ student: req.user._id }, { trainer: req.user._id }] }).distinct('_id');
  res.json({ unread: await Message.countDocuments({ conversation: { $in: chats }, sender: { $ne: req.user._id }, seenAt: null }) });
}
