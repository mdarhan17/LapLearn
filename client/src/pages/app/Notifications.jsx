import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Button, Card, Chips, Empty, Load, PageHead, Pagination } from '../../components/ui.jsx';
import { useLive } from '../../context/LiveContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { timeAgo } from '../../utils/format.js';

const DOODLES = { material: 'book', session: 'clock', assignment: 'pencil', marks: 'bulb', message: 'chat', application: 'bag', certificate: 'trophy', announcement: 'horn', enrollment: 'lappy', payment: 'coin' };

export default function Notifications() {
  const navigate = useNavigate();
  const { socket, refreshNotes } = useLive();
  const [unread, setUnread] = useState('');
  const [page, setPage] = useState(1);
  const state = useFetch('/notifications', { unread, page });
  const { reload } = state;

  useEffect(() => {
    socket?.on('notification', reload);
    return () => socket?.off('notification', reload);
  }, [socket, reload]);

  const open = async (item) => {
    if (!item.isRead) await api.put(`/notifications/${item._id}/read`).catch(() => {});
    refreshNotes();
    if (item.link) navigate(item.link);
    else reload();
  };
  const readAll = async () => {
    await api.put('/notifications/read-all').catch(() => {});
    refreshNotes();
    reload();
  };
  return (
    <>
      <PageHead title="Notifications" doodle="horn"><Button kind="soft" onClick={readAll}>Mark all as read</Button></PageHead>
      <div className="mb-4"><Chips label="Show" value={unread} onChange={(v) => { setUnread(v); setPage(1); }} options={[['', 'All'], ['true', 'Unread']]} /></div>
      <Load state={state}>
        {(data) => (
          <>
            <Card className="row-line !p-2">
              {data.items.map((item) => (
                <button key={item._id} type="button" onClick={() => open(item)} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-all hover:translate-x-1 hover:bg-violet/15 ${item.isRead ? 'opacity-75' : ''}`}>
                  <Doodle name={DOODLES[item.type]} size={48} quiet />
                  <span className="min-w-0 flex-1"><strong className="block">{item.title}</strong><span className="block text-sm text-soft">{item.text}</span></span>
                  <span className="shrink-0 text-right text-sm text-soft">{timeAgo(item.createdAt)}{!item.isRead && <span className="ml-auto mt-1 block h-2.5 w-2.5 rounded-full bg-pink shadow-[0_0_10px_#e83e9c]"><span className="sr-only">Unread</span></span>}</span>
                </button>
              ))}
              {!data.items.length && <Empty doodle="cloud" title="All quiet" text="New messages, marks and classes appear here." />}
            </Card>
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </Load>
    </>
  );
}
