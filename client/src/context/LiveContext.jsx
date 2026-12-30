// The live connection (Socket.IO): chat messages, notifications and the two counters.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api, { API_URL, getToken } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const LiveContext = createContext({});
export const useLive = () => useContext(LiveContext);

export function LiveProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadChats, setUnreadChats] = useState(0);
  const [unreadNotes, setUnreadNotes] = useState(0);
  const userId = user?._id;
  const role = user?.role;

  const refreshChats = useCallback(() => {
    if (role && role !== 'admin') api.get('/chats/unread').then(({ data }) => setUnreadChats(data.unread)).catch(() => {});
  }, [role]);
  const refreshNotes = useCallback(() => {
    api.get('/notifications', { params: { limit: 1 } }).then(({ data }) => setUnreadNotes(data.unread)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    refreshChats();
    refreshNotes();
    // The function reads the newest token for every reconnect.
    const live = io(API_URL || undefined, { auth: (send) => send({ token: getToken() }) });
    live.on('chat:message', refreshChats);
    live.on('notification', () => setUnreadNotes((n) => n + 1));
    live.io.on('reconnect', () => { refreshChats(); refreshNotes(); });
    setSocket(live);
    return () => {
      live.disconnect();
      setSocket(null);
    };
  }, [userId, refreshChats, refreshNotes]);

  return <LiveContext.Provider value={{ socket, unreadChats, unreadNotes, refreshChats, refreshNotes }}>{children}</LiveContext.Provider>;
}
