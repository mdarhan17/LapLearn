import { CheckCircle2, Plus, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FormModal } from '../../components/Form.jsx';
import { Avatar, Badge, Button, Card, Chips, Confirm, Empty, Load, Person } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { timeAgo } from '../../utils/format.js';

function Doubt({ doubt, manager, reload, onDelete }) {
  const { user } = useAuth();
  const toast = useToast();
  const [text, setText] = useState('');
  const owner = doubt.author?._id === user._id;
  const run = async (action) => {
    try {
      await action();
      setText('');
      reload();
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2"><span className="min-w-0 flex-1"><Person user={doubt.author} text={timeAgo(doubt.createdAt)} size={36} /></span>{doubt.solved && <Badge tone="good"><CheckCircle2 size={14} aria-hidden="true" />Solved</Badge>}{(owner || manager) && <><Button size="sm" kind="soft" onClick={() => run(() => api.put(`/doubts/${doubt._id}/solved`, { solved: !doubt.solved }))}>{doubt.solved ? 'Open again' : 'Mark as solved'}</Button><Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${doubt.title}`} onClick={onDelete} /></>}</div>
      <h2 className="mt-3 text-xl">{doubt.title}</h2>
      {doubt.text && <p className="mt-1 whitespace-pre-line">{doubt.text}</p>}
      <ul className="mt-4 grid gap-3">
        {doubt.answers.map((answer) => <li key={answer._id} className="flex gap-3"><Avatar user={answer.author} size={34} /><div className={`min-w-0 flex-1 rounded-[20px] rounded-tl-md px-4 py-2.5 ${answer.author?.role === 'student' ? 'bg-violet/10' : 'bg-orange/15'}`}><p className="text-sm"><strong>{answer.author?.name}</strong> {answer.author?.role !== 'student' && <Badge tone="warn">Trainer</Badge>} <span className="text-soft">{timeAgo(answer.createdAt)}</span></p><p className="mt-1 whitespace-pre-line">{answer.text}</p></div></li>)}
      </ul>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => api.post(`/doubts/${doubt._id}/answers`, { text })); }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write an answer" aria-label={`Answer: ${doubt.title}`} />
        <button type="submit" className="btn btn-main btn-icon shrink-0" aria-label="Send answer" disabled={text.trim().length < 2}><Send size={18} /></button>
      </form>
    </Card>
  );
}

export default function DoubtsTab({ course, manager }) {
  const toast = useToast();
  const [solved, setSolved] = useState('');
  const [asking, setAsking] = useState(false);
  const [remove, setRemove] = useState(null);
  const state = useFetch('/doubts', { course: course._id, solved });
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><Chips label="Show" value={solved} onChange={setSolved} options={[['', 'All'], ['false', 'Open'], ['true', 'Solved']]} /><Button icon={Plus} onClick={() => setAsking(true)}>Ask a doubt</Button></div>
      <Load state={state}>{(list) => <div className="grid gap-4">{list.map((doubt) => <Doubt key={doubt._id} doubt={doubt} manager={manager} reload={state.reload} onDelete={() => setRemove(doubt)} />)}{!list.length && <Card><Empty doodle="chat" title="No doubts here" text="Every question helps somebody else too." /></Card>}</div>}</Load>
      {asking && <FormModal title="Ask a doubt" submitText="Post doubt" fields={[{ name: 'title', label: 'Your question', required: true, hint: 'At least 5 characters' }, { name: 'text', label: 'Details', type: 'textarea', hint: 'What did you try? What happened?' }]} onSubmit={async (values) => { await api.post('/doubts', { ...values, course: course._id }); toast.success('Doubt posted.'); state.reload(); }} onClose={() => setAsking(false)} />}
      {remove && <Confirm title="Delete this doubt?" text="All its answers are deleted too." onClose={() => setRemove(null)} onConfirm={async () => { await api.delete(`/doubts/${remove._id}`); state.reload(); }} />}
    </>
  );
}
