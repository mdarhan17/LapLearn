import { Pencil, Plus, Timer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Badge, Button, Card, Confirm, Empty, Load, Modal, Person, Status, Table } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { niceDateTime, plural } from '../../utils/format.js';
import QuizEditor from './QuizEditor.jsx';

function Attempts({ quiz, onClose }) {
  const state = useFetch(`/quizzes/${quiz._id}/attempts`, { limit: 100 });
  return (
    <Modal wide title={`Results: ${quiz.title}`} onClose={onClose}>
      <Load state={state}>{({ items }) => <Table rows={items} empty={<Empty doodle="bulb" title="No attempts yet" />} columns={[['Student', (r) => <Person user={r.student} size={32} />], ['Attempt', (r) => r.attemptNo], ['Date', (r) => niceDateTime(r.startedAt)], ['Score', (r) => `${r.percent}%`], ['Result', (r) => <Status value={r.status === 'submitted' ? (r.passed ? 'passed' : 'failed') : r.status} />], ['Review', (r) => (r.status === 'running' ? '-' : <Link className="link" to={`/app/attempts/${r._id}`}>Open</Link>)]]} />}</Load>
    </Modal>
  );
}

export default function QuizzesTab({ course, manager }) {
  const toast = useToast();
  const state = useFetch('/quizzes', { course: course._id });
  const [open, setOpen] = useState(null);
  const publish = async (quiz) => {
    try {
      await api.put(`/quizzes/${quiz._id}/publish`, { published: !quiz.published });
      toast.success(quiz.published ? 'Quiz hidden.' : 'Quiz published.');
      state.reload();
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <>
      {manager && <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setOpen({ kind: 'edit' })}>New quiz</Button></div>}
      <Load state={state}>
        {(list) => list.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {list.map((quiz) => {
              const attempts = quiz.attempts || [];
              const running = attempts.find((a) => a.status === 'running');
              const best = Math.max(0, ...attempts.map((a) => a.percent));
              const left = quiz.attemptLimit - attempts.length;
              const finished = attempts.filter((a) => a.status !== 'running');
              return (
                <Card key={quiz._id} glow="#8b5cf6" className="flex flex-col gap-3">
                  <div className="flex items-start gap-3"><Doodle name="bulb" size={64} /><div className="min-w-0 flex-1"><h2 className="text-xl">{quiz.title}</h2><p className="flex flex-wrap items-center gap-x-3 text-sm text-soft"><span>{plural(quiz.questionCount, 'question')}</span><span className="inline-flex items-center gap-1"><Timer size={15} aria-hidden="true" />{quiz.timeLimitMin} min</span><span>Pass from {quiz.passPercent}%</span></p></div>{manager && <Status value={quiz.published ? 'published' : 'draft'} />}</div>
                  {manager ? (
                    <>
                      {quiz.madeByAi && !quiz.published && <Badge tone="warn">Made by AI. Check it before you publish.</Badge>}
                      <div className="mt-auto flex flex-wrap gap-2"><Button size="sm" kind={quiz.published ? 'soft' : 'main'} onClick={() => publish(quiz)}>{quiz.published ? 'Unpublish' : 'Publish'}</Button><Button size="sm" kind="soft" icon={Pencil} onClick={() => setOpen({ kind: 'edit', quiz })}>Edit</Button><Button size="sm" kind="soft" onClick={() => setOpen({ kind: 'attempts', quiz })}>Results ({quiz.attemptCount})</Button><Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${quiz.title}`} onClick={() => setOpen({ kind: 'delete', quiz })} /></div>
                    </>
                  ) : (
                    <>
                      {finished.length > 0 && <p className="flex flex-wrap items-center gap-2">Best score <strong className="font-display text-xl">{best}%</strong><Status value={finished.some((a) => a.passed) ? 'passed' : 'failed'} />{finished.map((a) => <Link key={a._id} className="link text-sm" to={`/app/attempts/${a._id}`}>Attempt {a.attemptNo}</Link>)}</p>}
                      <div className="mt-auto flex items-center justify-between gap-2"><span className="text-sm text-soft">{running ? 'An attempt is running' : left > 0 ? `${plural(left, 'attempt')} left` : 'No attempts left'}</span>{(running || left > 0) && <Button size="sm" to={`/app/quiz/${quiz._id}`}>{running ? 'Continue' : finished.length ? 'Try again' : 'Start quiz'}</Button>}</div>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        ) : <Card><Empty doodle="bulb" title="No quizzes yet" text={manager ? 'Create a quiz, then publish it.' : 'Quizzes appear here when your trainer publishes them.'} /></Card>}
      </Load>
      {open?.kind === 'edit' && <QuizEditor course={course} quiz={open.quiz} onClose={() => setOpen(null)} onSaved={state.reload} />}
      {open?.kind === 'attempts' && <Attempts quiz={open.quiz} onClose={() => setOpen(null)} />}
      {open?.kind === 'delete' && <Confirm title={`Delete ${open.quiz.title}?`} text="This works only while nobody has tried the quiz." onClose={() => setOpen(null)} onConfirm={async () => { await api.delete(`/quizzes/${open.quiz._id}`); state.reload(); }} />}
    </>
  );
}
