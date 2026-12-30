// Announcements. Used on the announcements page and inside a course.
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Doodle from '../../components/Doodle.jsx';
import { FormModal } from '../../components/Form.jsx';
import { Badge, Button, Card, Confirm, Empty, Load } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { timeAgo } from '../../utils/format.js';

export default function AnnouncementList({ course, manager }) {
  const { user } = useAuth();
  const toast = useToast();
  const [writing, setWriting] = useState(false);
  const [remove, setRemove] = useState(null);
  const state = useFetch('/announcements', { course: course?._id });
  const { data: batches } = useFetch(manager ? `/courses/${course._id}/batches` : null);
  const canWrite = manager || (!course && user.role === 'admin');

  const fields = [
    ...(course ? [{ name: 'batch', label: 'For', type: 'select', required: true, value: 'all', options: [['all', 'Everyone in this course'], ...(batches || []).map((b) => [b._id, b.name])] }] : []),
    { name: 'title', label: 'Title', required: true },
    { name: 'text', label: 'Message', type: 'textarea', rows: 5, required: true },
  ];
  const send = async ({ batch, title, text }) => {
    const place = !course ? { scope: 'all' } : batch === 'all' ? { scope: 'course', course: course._id } : { scope: 'batch', course: course._id, batch };
    await api.post('/announcements', { ...place, title, text });
    toast.success('Announcement sent.');
    state.reload();
  };
  return (
    <>
      {canWrite && <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setWriting(true)}>{course ? 'New announcement' : 'Announce to everyone'}</Button></div>}
      <Load state={state}>
        {(list) => (
          <div className="grid gap-4">
            {list.map((item) => (
              <Card key={item._id} glow="#ff8a2a" className="flex gap-4">
                <Doodle name="horn" size={64} className="max-sm:hidden" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl">{item.title}</h2><Badge>{item.scope === 'all' ? 'Everyone' : item.scope === 'batch' ? item.batch?.name : 'Course'}</Badge></div>
                  <p className="mt-1 whitespace-pre-line">{item.text}</p>
                  <p className="mt-2 text-sm text-soft">{item.author?.name}, {timeAgo(item.createdAt)}{!course && item.course && `, ${item.course.title}`}</p>
                </div>
                {(user.role === 'admin' || item.author?._id === user._id) && <Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${item.title}`} onClick={() => setRemove(item)} />}
              </Card>
            ))}
            {!list.length && <Card><Empty doodle="horn" title="No announcements" text="News appears here." /></Card>}
          </div>
        )}
      </Load>
      {writing && <FormModal title="New announcement" submitText="Send" fields={fields} onSubmit={send} onClose={() => setWriting(false)} />}
      {remove && <Confirm title={`Delete ${remove.title}?`} text="It disappears for everyone." onClose={() => setRemove(null)} onConfirm={async () => { await api.delete(`/announcements/${remove._id}`); state.reload(); }} />}
    </>
  );
}
