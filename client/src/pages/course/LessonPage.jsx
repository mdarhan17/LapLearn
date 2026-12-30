import { ArrowLeft, ArrowRight, Check, ExternalLink, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { buddySay } from '../../components/Buddy.jsx';
import { celebrate } from '../../components/Confetti.jsx';
import Doodle from '../../components/Doodle.jsx';
import { FormModal } from '../../components/Form.jsx';
import { Alert, Badge, Button, Card, Confirm, FileLink, Load } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { lessonFields } from './LapsTab.jsx';

// Finds the video id in all common YouTube links
const youtubeId = (url = '') => url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1];

function Video({ url }) {
  if (!url) return null;
  const id = youtubeId(url);
  if (id) return <iframe className="mb-6 aspect-video w-full rounded-3xl" src={`https://www.youtube-nocookie.com/embed/${id}`} title="Lesson video" allow="encrypted-media; picture-in-picture; fullscreen" />;
  return <p className="mb-6"><Button kind="sun" icon={ExternalLink} href={url}>Open the video</Button></p>;
}

function Notes({ lessonId, start }) {
  const toast = useToast();
  const [note, setNote] = useState(start);
  const [saved, setSaved] = useState(start);
  const save = async () => {
    try {
      await api.put(`/lessons/${lessonId}/note`, { note });
      setSaved(note);
      toast.success('Note saved.');
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <Card>
      <h2 className="text-xl">My notes</h2>
      <p className="mb-2 text-sm text-soft">Only you can read them.</p>
      <textarea className="input" rows={6} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} aria-label="My notes" placeholder="Write the main idea in your own words" />
      <Button size="sm" className="mt-2" disabled={note === saved} onClick={save}>{note === saved && note ? 'Saved' : 'Save note'}</Button>
    </Card>
  );
}

export default function LessonPage() {
  const { id, lessonId } = useParams();
  const { aiEnabled, refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const state = useFetch(`/lessons/${lessonId}`);
  const room = useFetch(`/courses/${id}`);
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState('');
  const [remove, setRemove] = useState(null);
  useTitle(state.data?.lesson.title || 'Lesson');

  const lessons = room.data?.laps.flatMap((lap, i) => lap.lessons.map((lesson) => ({ ...lesson, lapNumber: i + 1, lapTitle: lap.title }))) || [];
  const place = lessons.findIndex((lesson) => lesson._id === lessonId);
  const here = lessons[place];
  const previous = lessons[place - 1];
  const next = place >= 0 ? lessons[place + 1] : null;
  const go = (lesson) => navigate(`/app/courses/${id}/lessons/${lesson._id}`);

  useEffect(() => setOpen(''), [lessonId]);

  const mark = async (completed) => {
    setBusy('mark');
    try {
      const { data } = await api.put(`/lessons/${lessonId}/complete`, { completed });
      if (data.xp) toast.success(`Lesson done. +${data.xp} XP`);
      if (data.lapFinished) {
        celebrate();
        buddySay(data.progress.percent === 100 ? 'All laps done! Claim your certificate.' : 'Lap finished! You are fast.');
      }
      await Promise.all([state.reload(), room.reload(), refresh()]);
    } catch (error) {
      toast.error(error.message);
    }
    setBusy('');
  };
  const runAi = async (kind) => {
    setBusy(kind);
    try {
      await api.post(`/ai/lessons/${lessonId}/${kind}`);
      toast.success(kind === 'quiz' ? 'Draft quiz created. Check it in the Quizzes tab.' : 'Draft summary created. Please check it.');
      await state.reload();
    } catch (error) {
      toast.error(error.message);
    }
    setBusy('');
  };
  const saveLesson = async (values, message = 'Lesson saved.') => {
    await api.put(`/lessons/${lessonId}`, values);
    toast.success(message);
    await Promise.all([state.reload(), room.reload()]);
  };

  return (
    <Load state={state}>
      {({ lesson, manager, completed, note }) => (
        <>
          <Link to={`/app/courses/${id}`} className="mb-3 inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"><ArrowLeft size={18} aria-hidden="true" />{room.data?.course.title || 'Back to the course'}</Link>
          <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
            <Card className="min-w-0 sm:!p-8">
              {here && <p className="font-semibold text-soft">Lap {here.lapNumber}: {here.lapTitle}</p>}
              <div className="mb-6 flex items-start justify-between gap-4"><h1 className="text-4xl font-extrabold">{lesson.title}</h1>{manager && <Button size="sm" kind="soft" icon={Pencil} onClick={() => setOpen('edit')}>Edit</Button>}</div>
              <Video url={lesson.videoUrl} />
              <div className="prose-lesson text-lg">{lesson.content ? lesson.content.split(/\n{2,}/).map((part, i) => <p key={i}>{part}</p>) : <p className="text-soft">There are no written notes for this lesson.</p>}</div>

              {lesson.summary && (
                <section className="mt-6 rounded-3xl bg-violet/12 p-5">
                  <div className="mb-2 flex flex-wrap items-center gap-2"><Doodle name="robot" size={52} /><h2 className="text-xl">Short summary</h2>{manager && <Badge tone={lesson.summaryPublished ? 'good' : 'warn'}>{lesson.summaryPublished ? 'Students can see it' : 'Draft, please check'}</Badge>}</div>
                  <p className="whitespace-pre-line leading-relaxed">{lesson.summary}</p>
                  {manager && <div className="mt-3 flex gap-2"><Button size="sm" kind="soft" onClick={() => setOpen('summary')}>Edit summary</Button><Button size="sm" onClick={() => saveLesson({ title: lesson.title, summaryPublished: !lesson.summaryPublished }, lesson.summaryPublished ? 'Summary hidden.' : 'Summary published.').catch((e) => toast.error(e.message))}>{lesson.summaryPublished ? 'Hide' : 'Publish'}</Button></div>}
                </section>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[var(--hair)] pt-5">
                <Button kind="soft" icon={ArrowLeft} disabled={!previous} onClick={() => go(previous)} aria-label="Previous lesson" />
                {!manager && <Button kind={completed ? 'soft' : 'main'} icon={Check} busy={busy === 'mark'} onClick={() => mark(!completed)}>{completed ? 'Completed. Undo?' : 'Mark as completed'}</Button>}
                {next ? <Button kind={completed || manager ? 'main' : 'soft'} className="ml-auto" onClick={() => go(next)}>Next lesson <ArrowRight size={18} aria-hidden="true" /></Button> : !manager && <Button kind="sun" className="ml-auto" to={`/app/courses/${id}/finish`}>Finish line</Button>}
              </div>
            </Card>

            <div className="grid content-start gap-5">
              <Card>
                <div className="mb-2 flex items-center justify-between"><h2 className="text-xl">Study material</h2>{manager && <Button size="sm" kind="soft" icon={Plus} onClick={() => setOpen('material')}>Add</Button>}</div>
                <ul className="grid gap-2">
                  {lesson.materials.map((item) => (
                    <li key={item._id} className="flex items-center gap-1">
                      <span className="min-w-0 flex-1">{item.kind === 'file' ? <FileLink file={item.file} label={item.title} /> : <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-soft btn-sm max-w-full"><ExternalLink size={16} aria-hidden="true" /><span className="truncate">{item.title}</span></a>}</span>
                      {manager && <Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${item.title}`} onClick={() => setRemove(item)} />}
                    </li>
                  ))}
                </ul>
                {!lesson.materials.length && <p className="text-soft">No files for this lesson.</p>}
              </Card>
              {!manager && <Notes key={lesson._id} lessonId={lessonId} start={note} />}
              {manager && aiEnabled && (
                <Card><h2 className="mb-1 flex items-center gap-2 text-xl"><Sparkles size={20} className="text-orange" aria-hidden="true" />AI drafts</h2><p className="mb-3 text-sm text-soft">The AI reads the lesson notes. Students see a draft only after you publish it.</p><div className="flex flex-wrap gap-2"><Button size="sm" kind="soft" busy={busy === 'summary'} onClick={() => runAi('summary')}>Write summary</Button><Button size="sm" kind="soft" busy={busy === 'quiz'} onClick={() => runAi('quiz')}>Write quiz</Button></div></Card>
              )}
              {!manager && <Card className="flex items-center gap-3"><Doodle name="chat" size={68} /><p>Stuck here? <Link className="link" to={`/app/courses/${id}/doubts`}>Ask a doubt</Link></p></Card>}
            </div>
          </div>

          {open === 'edit' && <FormModal wide title="Edit lesson" initial={lesson} fields={lessonFields} onSubmit={(values) => saveLesson(values)} onClose={() => setOpen('')} />}
          {open === 'summary' && <FormModal title="Edit summary" initial={lesson} fields={[{ name: 'summary', label: 'Summary', type: 'textarea', rows: 8, required: true }]} onSubmit={(values) => saveLesson({ title: lesson.title, ...values })} onClose={() => setOpen('')} />}
          {open === 'material' && (
            <FormModal title="Add study material" submitText="Add" onClose={() => setOpen('')}
              intro={<div className="mb-4"><Alert tone="info">Students get a notification.</Alert></div>}
              fields={[
                { name: 'kind', label: 'What do you want to add?', type: 'select', required: true, options: [['file', 'A file'], ['link', 'A video or web link']], value: 'file' },
                { name: 'title', label: 'Title' },
                { name: 'file', label: 'File', type: 'file', required: true, accept: '.pdf,.ppt,.pptx,.doc,.docx,.zip,.png,.jpg,.jpeg,.webp', hint: 'PDF, PPT, Word, ZIP or image', showIf: (v) => v.kind === 'file' },
                { name: 'url', label: 'Link', type: 'url', required: true, showIf: (v) => v.kind === 'link' },
              ]}
              onSubmit={async (values) => { await api.post(`/lessons/${lessonId}/materials`, values); toast.success('Material added.'); await state.reload(); }}
            />
          )}
          {remove && <Confirm title={`Delete ${remove.title}?`} text="Students can no longer open it. This cannot be undone." onClose={() => setRemove(null)} onConfirm={async () => { await api.delete(`/lessons/${lessonId}/materials/${remove._id}`); await state.reload(); }} />}
        </>
      )}
    </Load>
  );
}
