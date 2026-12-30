import { ArrowDown, ArrowUp, Check, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FormModal } from '../../components/Form.jsx';
import { Badge, Button, Card, Confirm, Empty } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import api from '../../services/api.js';
import { plural } from '../../utils/format.js';

export const lessonFields = [
  { name: 'title', label: 'Title', required: true },
  { name: 'content', label: 'Lesson notes', type: 'textarea', rows: 10, hint: 'Leave an empty line between paragraphs. The AI helper also reads these notes.' },
  { name: 'videoUrl', label: 'Video link', type: 'url', half: true, hint: 'YouTube videos play inside the lesson' },
  { name: 'minutes', label: 'Minutes', type: 'number', min: 1, max: 600, required: true, half: true, value: 20 },
];

export default function LapsTab({ room, course, manager, reload }) {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [remove, setRemove] = useState(null);
  const nextId = room.progress?.nextLesson?._id;

  const run = async (action, message) => {
    try {
      await action();
      if (message) toast.success(message);
      await reload();
    } catch (error) {
      toast.error(error.message);
    }
  };
  const lapForm = (lap) => ({ title: lap ? 'Rename lap' : 'New lap', initial: lap, fields: [{ name: 'title', label: 'Lap title', required: true }], save: (values) => (lap ? api.put(`/laps/${lap._id}`, values) : api.post(`/courses/${course._id}/laps`, values)) });
  const tools = (type, item, isFirst, isLast) => (
    <span className="flex shrink-0">
      <Button size="sm" kind="ghost" icon={ArrowUp} aria-label={`Move ${item.title} up`} disabled={isFirst} onClick={() => run(() => api.put(`/${type}s/${item._id}/move`, { direction: 'up' }))} />
      <Button size="sm" kind="ghost" icon={ArrowDown} aria-label={`Move ${item.title} down`} disabled={isLast} onClick={() => run(() => api.put(`/${type}s/${item._id}/move`, { direction: 'down' }))} />
      {type === 'lap' && <Button size="sm" kind="ghost" icon={Pencil} aria-label={`Rename ${item.title}`} onClick={() => setForm(lapForm(item))} />}
      <Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${item.title}`} onClick={() => setRemove({ type, item })} />
    </span>
  );

  return (
    <>
      {manager && <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setForm(lapForm())}>Add lap</Button></div>}
      {!room.laps.length && <Card><Empty doodle="pencil" title="No laps yet" text={manager ? 'Add the first lap, then add lessons to it.' : 'Your trainer is preparing the first lap.'} /></Card>}
      <ol className="grid gap-4">
        {room.laps.map((lap, i) => {
          const done = lap.lessons.filter((lesson) => lesson.completed).length;
          const finished = !manager && lap.lessons.length > 0 && done === lap.lessons.length;
          return (
            <li key={lap._id} className="glass overflow-hidden p-4 sm:p-5">
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-xl font-bold text-white ${finished ? 'bg-gradient-to-br from-[#0b8a4b] to-[#12a150] shadow-[0_0_20px_-2px_#12a150]' : 'bg-gradient-to-br from-[#4f35e0] to-[#c4267a] shadow-[0_0_20px_-4px_#c4267a]'}`}>{finished ? <Check size={24} aria-label="Completed" /> : i + 1}</span>
                <div className="min-w-0 flex-1"><h2 className="text-xl">Lap {i + 1}: {lap.title}</h2><p className="text-sm text-soft">{manager ? plural(lap.lessons.length, 'lesson') : `${done} of ${plural(lap.lessons.length, 'lesson')} done`}</p></div>
                {manager && tools('lap', lap, i === 0, i === room.laps.length - 1)}
              </div>
              <ul className="grid gap-1">
                {lap.lessons.map((lesson, j) => (
                  <li key={lesson._id} className="flex items-center gap-1">
                    <Link to={`/app/courses/${course._id}/lessons/${lesson._id}`} className={`flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2.5 transition-all hover:translate-x-1.5 hover:bg-violet/15 ${lesson._id === nextId ? 'bg-orange/15 shadow-[inset_0_0_0_1.5px_#ff8a2a99]' : ''}`}>
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${lesson.completed ? 'border-leaf bg-leaf text-white' : 'border-violet/50'}`}>{lesson.completed ? <Check size={16} aria-label="Completed" /> : lesson._id === nextId ? <Play size={12} className="fill-current" aria-label="Next lesson" /> : null}</span>
                      <span className="min-w-0 flex-1 font-semibold">{lesson.title}</span>
                      {lesson.summaryWaiting && <Badge tone="warn">Check AI summary</Badge>}
                      {lesson.materialCount > 0 && <span className="text-sm text-soft max-sm:hidden">{plural(lesson.materialCount, 'file')}</span>}
                      <span className="shrink-0 text-sm text-soft">{lesson.minutes} min</span>
                    </Link>
                    {manager && tools('lesson', lesson, j === 0, j === lap.lessons.length - 1)}
                  </li>
                ))}
              </ul>
              {manager && <Button size="sm" kind="ghost" icon={Plus} className="mt-2" onClick={() => setForm({ title: `New lesson in ${lap.title}`, wide: true, fields: lessonFields, save: (values) => api.post(`/laps/${lap._id}/lessons`, values) })}>Add lesson</Button>}
            </li>
          );
        })}
      </ol>
      {form && <FormModal {...form} onClose={() => setForm(null)} onSubmit={async (values) => { await form.save(values); toast.success('Saved.'); await reload(); }} />}
      {remove && <Confirm title={`Delete ${remove.item.title}?`} text={remove.type === 'lap' ? 'Only an empty lap can be deleted.' : 'The notes, files and progress of this lesson are deleted. This cannot be undone.'} onClose={() => setRemove(null)} onConfirm={async () => { await api.delete(`/${remove.type}s/${remove.item._id}`); toast.success('Deleted.'); await reload(); }} />}
    </>
  );
}
