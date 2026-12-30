// Assignments. Students submit work, trainers review it.
import { CalendarClock, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FormModal } from '../../components/Form.jsx';
import { Badge, Button, Card, Confirm, Empty, FileLink, Load, Modal, Person, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { niceDateTime, timeAgo, timeLeft } from '../../utils/format.js';

const FILES = '.pdf,.ppt,.pptx,.doc,.docx,.zip,.png,.jpg,.jpeg,.webp';

function Work({ work }) {
  return (
    <div className="grid gap-2">
      {work.text && <p className="whitespace-pre-line rounded-2xl bg-violet/10 px-4 py-3">{work.text}</p>}
      <div className="flex flex-wrap items-center gap-3 empty:hidden">{work.link && <a className="link inline-flex items-center gap-1 break-all" href={work.link} target="_blank" rel="noopener noreferrer">{work.link}<ExternalLink size={14} aria-hidden="true" /></a>}<FileLink file={work.file} /></div>
      {work.feedback && <p className="rounded-2xl bg-orange/15 px-4 py-3"><strong>Feedback:</strong> {work.feedback}</p>}
    </div>
  );
}

function ReviewModal({ assignment, onClose }) {
  const toast = useToast();
  const state = useFetch(`/assignments/${assignment._id}/submissions`);
  const [grading, setGrading] = useState(null);
  return (
    <Modal wide title={`Submissions: ${assignment.title}`} onClose={onClose}>
      <Load state={state}>
        {({ submissions, studentCount }) => (
          <>
            <p className="mb-2 text-soft">{submissions.length} of {studentCount} students submitted.</p>
            <ul className="row-line">
              {submissions.map((work) => (
                <li key={work._id} className="grid gap-3 py-4">
                  <div className="flex flex-wrap items-center gap-2"><span className="min-w-0 flex-1"><Person user={work.student} text={timeAgo(work.submittedAt)} /></span>{work.isLate && <Status value="late" />}{work.status === 'graded' && <strong>{work.marks} / {assignment.maxMarks}</strong>}<Status value={work.status === 'graded' ? (work.passed ? 'passed' : 'failed') : work.status} /></div>
                  <Work work={work} />
                  {work.status !== 'returned' && <div><Button size="sm" kind={work.status === 'graded' ? 'soft' : 'main'} onClick={() => setGrading(work)}>{work.status === 'graded' ? 'Change marks' : 'Review'}</Button></div>}
                </li>
              ))}
            </ul>
            {!submissions.length && <Empty doodle="pencil" title="No submissions yet" />}
          </>
        )}
      </Load>
      {grading && (
        <FormModal title={`Review: ${grading.student.name}`} submitText="Send to student" initial={{ marks: grading.marks, feedback: grading.feedback }} onClose={() => setGrading(null)}
          fields={[
            { name: 'action', label: 'Decision', type: 'select', required: true, value: 'grade', options: [['grade', 'Give marks'], ['return', 'Return for improvement']] },
            { name: 'marks', label: `Marks out of ${assignment.maxMarks}`, type: 'number', min: 0, max: assignment.maxMarks, step: 0.5, required: true, hint: `Pass from ${assignment.passMarks}`, showIf: (v) => v.action === 'grade' },
            { name: 'feedback', label: 'Feedback', type: 'textarea' },
          ]}
          onSubmit={async (values) => { await api.put(`/submissions/${grading._id}/grade`, values); toast.success('Review sent.'); state.reload(); }}
        />
      )}
    </Modal>
  );
}

export default function AssignmentList({ course, manager, view = 'all', showCourse }) {
  const { user } = useAuth();
  const toast = useToast();
  const state = useFetch('/assignments', { course: course?._id });
  const [open, setOpen] = useState(null); // { kind, item }
  const isStudent = user.role === 'student';

  const fields = [
    { name: 'title', label: 'Title', required: true },
    { name: 'instructions', label: 'Instructions', type: 'textarea', rows: 5, required: true },
    { name: 'dueAt', label: 'Deadline', type: 'datetime', required: true },
    { name: 'maxMarks', label: 'Maximum marks', type: 'number', min: 1, max: 1000, required: true, half: true, value: 100 },
    { name: 'passMarks', label: 'Pass marks', type: 'number', min: 0, max: 1000, required: true, half: true, value: 40 },
    { name: 'file', label: 'Question file', type: 'file', accept: FILES },
  ];
  const save = async (form) => {
    form.append('course', open.item?.course._id || course._id);
    if (open.item) await api.put(`/assignments/${open.item._id}`, form);
    else await api.post('/assignments', form);
    toast.success(open.item ? 'Assignment saved.' : 'Assignment published. Students get a notification.');
    state.reload();
  };
  const submit = async (form) => {
    await api.post(`/assignments/${open.item._id}/submit`, form);
    toast.success('Work submitted.');
    state.reload();
  };

  return (
    <>
      {manager && <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setOpen({ kind: 'form' })}>New assignment</Button></div>}
      <Load state={state}>
        {(all) => {
          const waiting = (a) => (isStudent ? !a.mySubmission || a.mySubmission.status === 'returned' : a.toReview > 0);
          const list = all.filter((a) => (view === 'todo' ? waiting(a) : view === 'done' ? a.mySubmission : true));
          if (!list.length) return <Card><Empty doodle="pencil" title={view === 'todo' ? 'Nothing to do' : 'No assignments'} text={manager ? 'Create the first assignment for this course.' : view === 'todo' ? 'You are ahead of the race.' : 'Assignments appear here.'} /></Card>;
          return (
            <ul className="grid gap-4">
              {list.map((item) => {
                const mine = item.mySubmission;
                const late = new Date(item.dueAt) < new Date();
                const canSend = isStudent && (!mine || mine.status === 'returned' || !late);
                return (
                  <li key={item._id} className="glass grid gap-3 p-5">
                    <div className="flex flex-wrap items-start gap-2">
                      <div className="min-w-0 flex-1 basis-56"><h2 className="text-xl">{item.title}</h2>{showCourse && <p className="text-sm text-soft">{item.course.title}</p>}</div>
                      {isStudent && <>{mine?.isLate && <Status value="late" />}<Status value={!mine ? (late ? 'overdue' : 'pending') : mine.status === 'graded' ? (mine.passed ? 'passed' : 'failed') : mine.status}>{!mine && !late ? 'To do' : undefined}</Status></>}
                      {!isStudent && item.toReview > 0 && <Badge tone="warn">{item.toReview} to review</Badge>}
                    </div>
                    <p className="max-w-3xl whitespace-pre-line">{item.instructions}</p>
                    <FileLink file={item.file} />
                    <p className="flex flex-wrap items-center gap-x-4 text-sm text-soft"><span className="inline-flex items-center gap-1.5"><CalendarClock size={16} aria-hidden="true" />{niceDateTime(item.dueAt)}{!late && `, ${timeLeft(item.dueAt)}`}</span><span>{item.maxMarks} marks, pass from {item.passMarks}</span></p>
                    {mine && <div className="border-t border-[var(--hair)] pt-3">{mine.status === 'graded' && <p className="mb-2 font-display text-2xl font-bold text-brand">{mine.marks} / {item.maxMarks}</p>}<Work work={mine} /></div>}
                    <div className="flex flex-wrap gap-2 empty:hidden">
                      {canSend && <Button size="sm" kind={mine && mine.status !== 'returned' ? 'soft' : 'main'} onClick={() => setOpen({ kind: 'submit', item })}>{mine ? 'Submit a new version' : late ? 'Submit late' : 'Submit work'}</Button>}
                      {!isStudent && <Button size="sm" onClick={() => setOpen({ kind: 'review', item })}>Submissions ({item.submissionCount})</Button>}
                      {manager && <><Button size="sm" kind="soft" icon={Pencil} onClick={() => setOpen({ kind: 'form', item })}>Edit</Button><Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${item.title}`} onClick={() => setOpen({ kind: 'delete', item })} /></>}
                    </div>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </Load>
      {open?.kind === 'form' && <FormModal wide title={open.item ? 'Edit assignment' : 'New assignment'} initial={open.item && { ...open.item, file: '' }} fields={fields} onSubmit={save} submitText={open.item ? 'Save changes' : 'Publish assignment'} onClose={() => setOpen(null)} />}
      {open?.kind === 'submit' && (
        <FormModal title={`Submit: ${open.item.title}`} submitText="Submit work" onClose={() => setOpen(null)} onSubmit={submit}
          intro={<p className="mb-4 text-soft">Add a file, a text or a link. One of them is enough.{open.item.mySubmission && ' The new version replaces the old one and its marks.'}</p>}
          fields={[{ name: 'file', label: 'File', type: 'file', accept: FILES }, { name: 'text', label: 'Text', type: 'textarea' }, { name: 'link', label: 'Link', type: 'url', placeholder: 'https://github.com/...' }]}
        />
      )}
      {open?.kind === 'review' && <ReviewModal assignment={open.item} onClose={() => { setOpen(null); state.reload(); }} />}
      {open?.kind === 'delete' && <Confirm title={`Delete ${open.item.title}?`} text="This works only while nobody has submitted work." onClose={() => setOpen(null)} onConfirm={async () => { await api.delete(`/assignments/${open.item._id}`); state.reload(); }} />}
    </>
  );
}
