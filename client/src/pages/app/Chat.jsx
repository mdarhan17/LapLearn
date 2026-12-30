import { ArrowLeft, Check, CheckCheck, Paperclip, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Avatar, Button, Card, Empty, FileLink, Load, SearchBox } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLive } from '../../context/LiveContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { niceDate, niceTime, timeAgo } from '../../utils/format.js';

function Room({ chat, onBack, onChange }) {
  const { user } = useAuth();
  const { socket, refreshChats } = useLive();
  const toast = useToast();
  const [messages, setMessages] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const bottom = useRef(null);
  const typingTimer = useRef(null);
  const lastTyping = useRef(0);
  const fileInput = useRef(null);

  // Adds a message only once. It can arrive from the socket and from the API.
  const add = useCallback((message) => setMessages((old) => (old?.some((m) => m._id === message._id) ? old : [...(old || []), message])), []);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/chats/${chat._id}/messages`);
      setMessages(data.messages);
      setHasMore(data.hasMore);
      refreshChats();
      onChange();
    } catch (error) {
      toast.error(error.message);
    }
  }, [chat._id, refreshChats, onChange, toast]);

  useEffect(() => {
    setMessages(null);
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const onMessage = (message) => {
      if (message.conversation !== chat._id) return;
      add(message);
      if (message.sender !== user._id) {
        setTyping(false);
        // "Seen" only when the tab is really open
        if (document.visibilityState === 'visible') socket.emit('chat:seen', { conversationId: chat._id }, refreshChats);
      }
    };
    const onSeen = ({ conversationId, seenAt }) => conversationId === chat._id && setMessages((old) => old?.map((m) => (m.sender === user._id && !m.seenAt ? { ...m, seenAt } : m)));
    const onTyping = ({ conversationId, typing: value }) => {
      if (conversationId !== chat._id) return;
      setTyping(value);
      clearTimeout(typingTimer.current);
      if (value) typingTimer.current = setTimeout(() => setTyping(false), 4000);
    };
    const onVisible = () => document.visibilityState === 'visible' && socket.emit('chat:seen', { conversationId: chat._id }, refreshChats);
    socket.on('chat:message', onMessage);
    socket.on('chat:seen', onSeen);
    socket.on('chat:typing', onTyping);
    socket.io.on('reconnect', load); // get the messages that arrived while offline
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      socket.off('chat:message', onMessage);
      socket.off('chat:seen', onSeen);
      socket.off('chat:typing', onTyping);
      socket.io.off('reconnect', load);
      document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(typingTimer.current);
    };
  }, [socket, chat._id, user._id, add, load, refreshChats]);

  const lastId = messages?.at(-1)?._id;
  useEffect(() => {
    bottom.current?.scrollTo({ top: bottom.current.scrollHeight });
  }, [lastId, typing]);

  const older = async () => {
    const { data } = await api.get(`/chats/${chat._id}/messages`, { params: { before: messages[0].createdAt } });
    setMessages((old) => [...data.messages, ...old]);
    setHasMore(data.hasMore);
  };
  const change = (value) => {
    setText(value);
    if (Date.now() - lastTyping.current > 1500) {
      lastTyping.current = Date.now();
      socket?.emit('chat:typing', { conversationId: chat._id, typing: true });
    }
  };
  const send = async (event) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setText('');
    try {
      if (socket?.connected) {
        const answer = await socket.timeout(8000).emitWithAck('chat:send', { conversationId: chat._id, text: clean });
        if (!answer.ok) throw new Error(answer.message);
        add(answer.message);
      } else {
        const { data } = await api.post(`/chats/${chat._id}/messages`, { text: clean });
        add(data);
      }
      lastTyping.current = 0;
      onChange();
    } catch (error) {
      setText(clean); // keep the text, so nothing is lost
      toast.error(error.message === 'operation has timed out' ? 'No answer from the server. Please send it again.' : error.message);
    }
  };
  const sendFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post(`/chats/${chat._id}/messages`, form);
      add(data);
      onChange();
    } catch (error) {
      toast.error(error.message);
    }
    setBusy(false);
  };

  return (
    <Card className="flex h-full min-h-0 flex-col !p-0">
      <header className="flex items-center gap-3 border-b border-[var(--hair)] p-3">
        <Button kind="ghost" icon={ArrowLeft} aria-label="All chats" className="md:!hidden" onClick={onBack} />
        <Avatar user={chat.partner} size={44} online={chat.partner.online} />
        <div className="min-w-0"><h2 className="truncate text-lg">{chat.partner.name}</h2><p className="text-sm text-soft">{typing ? 'typing...' : chat.partner.online ? 'Online' : chat.partner.lastSeen ? `Last seen ${timeAgo(chat.partner.lastSeen)}` : 'Offline'}</p></div>
        <Doodle name="chat" size={52} className="ml-auto" />
      </header>

      <div ref={bottom} className="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite">
        {hasMore && <div className="mb-3 text-center"><Button kind="soft" size="sm" onClick={older}>Older messages</Button></div>}
        {messages?.length === 0 && <Empty doodle="chat" title="Say hello" text="Only you two can read this chat." />}
        <ul className="grid grid-cols-1 gap-1.5">
          {messages?.map((message, i) => {
            const mine = message.sender === user._id;
            const newDay = i === 0 || niceDate(messages[i - 1].createdAt) !== niceDate(message.createdAt);
            return (
              <li key={message._id} className={`grid ${mine ? 'justify-items-end' : 'justify-items-start'}`}>
                {newDay && <span className="my-3 w-full text-center text-sm font-semibold text-soft">{niceDate(message.createdAt)}</span>}
                <div className={`max-w-[82%] rounded-[20px] px-4 py-2.5 ${mine ? 'rounded-br-md bg-gradient-to-br from-[#4f35e0] to-[#8a2be2] text-white shadow-[0_10px_24px_-14px_#8a2be2]' : 'rounded-bl-md bg-[var(--panel-strong)]'}`}>
                  {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
                  {message.file && <span className="text-ink"><FileLink file={message.file} /></span>}
                  <span className={`mt-0.5 flex items-center justify-end gap-1 text-xs ${mine ? 'text-white/85' : 'text-soft'}`}>{niceTime(message.createdAt)}{mine && (message.seenAt ? <CheckCheck size={15} aria-label="Seen" /> : <Check size={15} aria-label="Sent" />)}</span>
                </div>
              </li>
            );
          })}
          {typing && <li className="flex w-fit gap-1 rounded-[20px] bg-[var(--panel-strong)] px-4 py-3.5" aria-label="typing">{[0, 1, 2].map((n) => <span key={n} className="h-2 w-2 animate-bounce rounded-full bg-violet" style={{ animationDelay: `${n * 0.15}s` }} />)}</li>}
        </ul>
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-[var(--hair)] p-3">
        <input ref={fileInput} type="file" className="hidden" onChange={sendFile} accept=".pdf,.ppt,.pptx,.doc,.docx,.zip,.png,.jpg,.jpeg,.webp" />
        <Button kind="soft" icon={Paperclip} busy={busy} aria-label="Send a file" onClick={() => fileInput.current.click()} />
        <textarea className="input max-h-32 resize-none" rows={1} value={text} maxLength={3000} placeholder="Write a message" aria-label="Message" onChange={(e) => change(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
        <button type="submit" className="btn btn-main btn-icon shrink-0" aria-label="Send" disabled={!text.trim()}><Send size={19} /></button>
      </form>
    </Card>
  );
}

export default function Chat() {
  useTitle('Messages');
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useLive();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const state = useFetch('/chats');
  const { reload, setData } = state;

  useEffect(() => {
    if (!socket) return undefined;
    const presence = ({ userId, online }) =>
      setData((old) => {
        const update = (p) => (p._id === userId ? { ...p, online, lastSeen: online ? p.lastSeen : new Date() } : p);
        return old && { chats: old.chats.map((c) => ({ ...c, partner: update(c.partner) })), contacts: old.contacts.map(update) };
      });
    socket.on('chat:message', reload);
    socket.on('chat:presence', presence);
    return () => {
      socket.off('chat:message', reload);
      socket.off('chat:presence', presence);
    };
    // setData is safe to leave out: it always works with the newest list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, reload]);

  const start = async (person) => {
    try {
      const { data } = await api.post('/chats', { user: person._id });
      await reload();
      navigate(`/app/chat/${data._id}`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <Load state={state}>
      {({ chats, contacts }) => {
        const open = chats.find((chat) => chat._id === id);
        const match = (person) => person.name.toLowerCase().includes(search.toLowerCase());
        const row = 'flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-all hover:translate-x-1 hover:bg-violet/15';
        return (
          <div className="grid h-[calc(100dvh-108px)] min-h-[440px] gap-4 md:grid-cols-[310px_minmax(0,1fr)]">
            <Card className={`min-h-0 overflow-y-auto overflow-x-hidden !p-3 ${open ? 'max-md:hidden' : ''}`}>
              <h1 className="px-1 pb-2 text-2xl font-extrabold">Messages</h1>
              <SearchBox value={search} onChange={setSearch} placeholder="Search people" />
              <ul className="mt-2 grid grid-cols-1 gap-1">
                {chats.filter((chat) => match(chat.partner)).map((chat) => (
                  <li key={chat._id}>
                    <button type="button" onClick={() => navigate(`/app/chat/${chat._id}`)} className={`${row} ${chat._id === id ? 'bg-violet/20' : ''}`}>
                      <Avatar user={chat.partner} size={46} online={chat.partner.online} />
                      <span className="min-w-0 flex-1"><strong className="block truncate">{chat.partner.name}</strong><span className="block truncate text-sm text-soft">{chat.lastText || 'No messages yet'}</span></span>
                      {chat.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#d11a5b] px-1.5 text-xs font-bold text-white shadow-[0_0_14px_#e83e9c]">{chat.unread}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {contacts.length > 0 && <p className="mt-3 px-1 text-sm font-semibold text-soft">Start a new chat</p>}
              <ul className="grid grid-cols-1 gap-1">
                {contacts.filter(match).map((person) => <li key={person._id}><button type="button" onClick={() => start(person)} className={row}><Avatar user={person} size={40} online={person.online} /><span className="min-w-0"><strong className="block truncate">{person.name}</strong><span className="block truncate text-sm text-soft">{person.expertise || person.role}</span></span></button></li>)}
              </ul>
              {!chats.length && !contacts.length && <Empty doodle="chat" title="Nobody to chat with yet" text={user.role === 'student' ? 'Join a course or an internship to write to its trainer.' : 'Students appear here after they join your course.'} />}
            </Card>
            <div className={`min-h-0 ${open ? '' : 'max-md:hidden'}`}>
              {open ? <Room key={open._id} chat={open} onBack={() => navigate('/app/chat')} onChange={reload} /> : <Card className="grid h-full place-items-center"><Empty doodle="chat" title="Choose a chat" text="Messages arrive in real time." /></Card>}
            </div>
          </div>
        );
      }}
    </Load>
  );
}
