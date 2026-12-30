import { useState } from 'react';
import { Badge, Button, Card, Empty, Load, PageHead, Pagination } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { niceDateTime } from '../../utils/format.js';

export default function ContactMessages() {
  const [page, setPage] = useState(1);
  const state = useFetch('/admin/contact-messages', { page });
  const mark = async (item) => {
    await api.put(`/admin/contact-messages/${item._id}`, { isRead: !item.isRead }).catch(() => {});
    state.reload();
  };
  return (
    <>
      <PageHead title="Contact messages" text="Sent from the public contact form." doodle="chat" />
      <Load state={state}>
        {(data) => (
          <div className="grid gap-4">
            {data.items.map((item) => (
              <Card key={item._id}>
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl">{item.subject}</h2>{!item.isRead && <Badge tone="warn">New</Badge>}<span className="ml-auto text-sm text-soft">{niceDateTime(item.createdAt)}</span></div>
                <p className="my-3 whitespace-pre-line">{item.message}</p>
                <div className="flex flex-wrap items-center gap-2"><span className="mr-auto text-soft">{item.name}, {item.email}</span><Button size="sm" kind="soft" onClick={() => mark(item)}>{item.isRead ? 'Mark as new' : 'Mark as read'}</Button><a className="btn btn-main btn-sm" href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}>Reply by email</a></div>
              </Card>
            ))}
            {!data.items.length && <Card><Empty doodle="chat" title="No messages" text="Messages from visitors appear here." /></Card>}
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </div>
        )}
      </Load>
    </>
  );
}
