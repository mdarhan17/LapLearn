import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { getUserFromToken } from '../middleware/auth.js';
import { Conversation, User } from '../models/index.js';
import { openConversation, saveMessage, markSeen } from '../utils/chat.js';
import { sameId } from '../utils/helpers.js';
import { setIo } from './io.js';

// How many open tabs each user has. A user is online when the number is above 0.
const online = new Map();
export const isOnline = (userId) => online.has(String(userId));

export function startSockets(httpServer) {
  const io = new Server(httpServer, { cors: { origin: env.clientUrl }, maxHttpBufferSize: 100 * 1024 });
  setIo(io);

  // The same login token is used for the API and for the socket.
  io.use(async (socket, next) => {
    try {
      socket.data.token = socket.handshake.auth?.token || '';
      socket.data.user = await getUserFromToken(socket.data.token);
      next();
    } catch (error) {
      next(new Error(error.message));
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.data.user._id);
    socket.join(`user:${userId}`);
    online.set(userId, (online.get(userId) || 0) + 1);

    // Runs a handler, checks the login again, and always answers with ok or error.
    const on = (event, handler) =>
      socket.on(event, async (data, reply) => {
        const answer = typeof reply === 'function' ? reply : () => {};
        try {
          const user = await getUserFromToken(socket.data.token);
          answer({ ok: true, ...(await handler(user, data || {})) });
        } catch (error) {
          answer({ ok: false, message: error.status ? error.message : 'Something went wrong.' });
        }
      });

    on('chat:send', async (user, { conversationId, text }) => {
      const chat = await openConversation(user, conversationId, { toSend: true });
      return { message: await saveMessage(chat, user, { text }) };
    });

    on('chat:typing', async (user, { conversationId, typing }) => {
      const chat = await openConversation(user, conversationId);
      const other = sameId(chat.student, user) ? chat.trainer : chat.student;
      io.to(`user:${other._id || other}`).emit('chat:typing', { conversationId, typing: Boolean(typing) });
    });

    on('chat:seen', async (user, { conversationId }) => {
      await markSeen(await openConversation(user, conversationId), user);
    });

    // Tell only the chat partners of this user, not everyone.
    const tellPartners = async (value) => {
      const chats = await Conversation.find({ $or: [{ student: userId }, { trainer: userId }] }).lean();
      chats.forEach((chat) => {
        const other = sameId(chat.student, userId) ? chat.trainer : chat.student;
        io.to(`user:${other}`).emit('chat:presence', { userId, online: value });
      });
    };

    socket.on('disconnect', async () => {
      const left = (online.get(userId) || 1) - 1;
      if (left > 0) return online.set(userId, left);
      online.delete(userId);
      try {
        await User.updateOne({ _id: userId }, { lastSeen: new Date() });
        await tellPartners(false);
      } catch {
        // the server is closing
      }
    });

    if (online.get(userId) === 1) await tellPartners(true).catch(() => {});
  });

  return io;
}
