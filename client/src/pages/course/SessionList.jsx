// Live classes. Used on the "Live classes" page and inside a course.
import { CalendarClock, Plus, Video } from 'lucide-react';
import { useState } from 'react';
import Doodle from '../../components/Doodle.jsx';
import { FormModal } from '../../components/Form.jsx';
import { Badge, Button, Card, Confirm, Empty, Load, Modal, Person, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useNow } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { niceDateTime } from '../../utils/format.js';

const MARKS = [['present', 'Present', 'good'], ['late', 'Late', 'warn'], ['absent', 'Absent', 'bad']];

function AttendanceModal({ session, onClose }) {
  const toast = useToast();
  const state = useFetch(`/sessions/${session._id}/attendance`);
  const [marks, setMarks] = useState({});
  const [busy, setBusy] = useState(false);
  const save = async (students) => {
    setBusy(true);
    try {
      const list = students.map((s) => ({ student: s._id, status: marks[s._id] || s.status })).filter((m) => m.status);
      const { data } = await api.put(`/sessions/${session._id}/attendance`, { marks: list });
      toast.success(data.message);
      onClose();
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  };
  return (
    <Modal wide title={`Attendance: ${session.title}`} onClose={onClose}>
      <Load state={state}>
        {({ students }) => students.length ? (
          <>
            <div className="mb-2 flex justify-end"><Button size="sm" kind="soft" onClick={() => setMarks(Object.fromEntries(students.map((s) => [s._id, 'present'])))}>Mark all present</Button></div>
            <ul className="row-line">
              {students.map((student) => {
                const current = marks[student._id] || student.status;
                return (
                  <li key={student._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <Person user={student} text={student.usn} size={36} />
                    <span className="flex gap-1" role="group" aria-label={`Attendance of ${student.name}`}>{MARKS.map(([value, text]) => <button key={value} type="button" aria-pressed={current === value} onClick={() => setMarks((old) => ({ ...old, [student._id]: value }))} className={`btn btn-sm ${current === value ? { present: 'bg-[#0b7a3b] text-white', late: 'bg-[#ffb347] text-[#2b1200]', absent: 'bg-[#c4124f] text-white' }[value] : 'btn-soft'}`}>{text}</button>)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex justify-end gap-2"><Button kind="soft" onClick={onClose}>Cancel</Button><Button busy={busy} onClick={() => save(students)}>Save attendance</Button></div>
          </>
        ) : <Empty doodle="lappy" title="No students in this batch" />}
      </Load>
    </Modal>
  );
}

export default function SessionList({ course, manager, view, showCourse }) {
  const { user } = useAuth();
  const toast = useToast();
  useNow(20); // draws again, so the Join button opens at the right time
  const state = useFetch('/sessions', { course: course?._id });
  const { data: batches } = useFetch(manager ? `/courses/${course._id}/batches` : null);
  const [open, setOpen] = useState(null); // { kind, session }
  const canManage = manager || (showCourse && user.role !== 'student');

  const join = async (session) => {
    // The window opens before the request, because browsers block late windows.
    const tab = window.open('', '_blank');
    try {
      const { data } = await api.post(`/sessions/${session._id}/join`);
      if (tab) {
        tab.opener = null;
        tab.location.href = data.link;
      } else window.location.href = data.link;
    } catch (error) {
      tab?.close();
      toast.error(error.message);
    }
  };
  const save = async (values) => {
    const data = { course: open.session?.course._id || course._id, ...values, batch: values.batch || open.session?.batch._id };
    if (open.session) await api.put(`/sessions/${open.session._id}`, data);
    else await api.post('/sessions', data);
    toast.success(open.session ? 'Class updated. Students are told about a new time.' : 'Class planned. Students get a notification.');
    state.reload();
  };
  const fields = [
    { name: 'title', label: 'Title', required: true },
    ...(batches ? [{ name: 'batch', label: 'Batch', type: 'select', required: true, options: batches.map((b) => [b._id, b.name]) }] : []),
    { name: 'startAt', label: 'Date and time', type: 'datetime', required: true, half: true },
    { name: 'durationMin', label: 'Duration in minutes', type: 'number', min: 5, max: 600, required: true, half: true, value: 60 },
    { name: 'link', label: 'Google Meet or Zoom link', type: 'url', required: true, placeholder: 'https://meet.google.com/...' },
  ];

  // The state is calculated from the clock, so the page stays correct while it is open.
  const describe = (s) => {
    const start = new Date(s.startAt).getTime();
    const end = start + s.durationMin * 60000;
    const now = Date.now();
    const status = s.state === 'cancelled' ? 'cancelled' : now >= end ? 'past' : now >= start ? 'live' : 'upcoming';
    return { ...s, state: status, canJoin: status === 'live' || (status === 'upcoming' && now >= start - 600000) };
  };

  return (
    <>
      {manager && <div className="mb-4 flex justify-end"><Button icon={Plus} disabled={!batches?.length} title={batches?.length ? '' : 'Create a batch first'} onClick={() => setOpen({ kind: 'form' })}>Plan a class</Button></div>}
      <Load state={state}>
        {(all) => {
          const list = all.map(describe).filter((s) => (view === 'next' ? ['upcoming', 'live'].includes(s.state) : view === 'past' ? ['past', 'cancelled'].includes(s.state) : true));
          if (view !== 'past') list.sort((a, b) => (['live', 'upcoming'].includes(b.state) - ['live', 'upcoming'].includes(a.state)) || (['past', 'cancelled'].includes(a.state) ? new Date(b.startAt) - new Date(a.startAt) : new Date(a.startAt) - new Date(b.startAt)));
          if (!list.length) return <Card><Empty doodle="clock" title="No classes here" text={manager ? 'Plan the first live class for a batch.' : 'Planned classes appear here.'} /></Card>;
          return (
            <ul className="grid gap-4">
              {list.map((session) => (
                <li key={session._id} className="glass glow flex flex-wrap items-center gap-4 p-4 sm:p-5" style={{ '--glow': session.state === 'live' ? '#e11d48' : '#16bfe8' }}>
                  <Doodle name={session.state === 'cancelled' ? 'cloud' : 'clock'} mood={session.state === 'cancelled' ? 'sad' : session.state === 'live' ? 'wow' : 'happy'} size={72} className="max-sm:hidden" />
                  <div className="min-w-0 flex-1 basis-60">
                    <h2 className="flex flex-wrap items-center gap-2 text-xl">{session.title}{session.state === 'live' ? <Badge tone="bad"><span className="h-2 w-2 animate-pulse rounded-full bg-ruby" />Live now</Badge> : <Status value={session.state} />}{session.myAttendance && <Status value={session.myAttendance} />}</h2>
                    <p className="mt-1 flex items-center gap-1.5 font-semibold"><CalendarClock size={17} aria-hidden="true" />{niceDateTime(session.startAt)}, {session.durationMin} min</p>
                    <p className="text-sm text-soft">{showCourse && `${session.course.title}, `}{session.batch?.name}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['live', 'upcoming'].includes(session.state) && <Button icon={Video} disabled={!session.canJoin} title={session.canJoin ? '' : 'Opens 10 minutes before the start'} onClick={() => join(session)}>Join</Button>}
                    {session.recordingUrl && <Button kind="soft" href={session.recordingUrl}>Recording</Button>}
                    {canManage && session.state !== 'cancelled' && (
                      <>
                        {session.state !== 'upcoming' && <Button kind="soft" onClick={() => setOpen({ kind: 'attendance', session })}>Attendance</Button>}
                        {session.state === 'past' && <Button kind="ghost" onClick={() => setOpen({ kind: 'recording', session })}>{session.recordingUrl ? 'Edit recording' : 'Add recording'}</Button>}
                        {session.state === 'upcoming' && <><Button kind="soft" onClick={() => setOpen({ kind: 'form', session })}>Reschedule</Button><Button kind="ghost" onClick={() => setOpen({ kind: 'cancel', session })}>Cancel class</Button></>}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </Load>
      {open?.kind === 'form' && <FormModal title={open.session ? 'Edit or reschedule' : 'Plan a live class'} initial={open.session && { ...open.session, batch: open.session.batch._id }} fields={fields} submitText={open.session ? 'Save changes' : 'Plan class'} onSubmit={save} onClose={() => setOpen(null)} />}
      {open?.kind === 'recording' && <FormModal title="Recording link" initial={open.session} fields={[{ name: 'recordingUrl', label: 'Link', type: 'url', hint: 'Leave it empty to remove the recording' }]} onSubmit={async (values) => { await api.put(`/sessions/${open.session._id}/recording`, values); toast.success('Recording saved.'); state.reload(); }} onClose={() => setOpen(null)} />}
      {open?.kind === 'attendance' && <AttendanceModal session={open.session} onClose={() => setOpen(null)} />}
      {open?.kind === 'cancel' && <Confirm title={`Cancel ${open.session.title}?`} text="All students of the batch are told." action="Cancel class" onClose={() => setOpen(null)} onConfirm={async () => { await api.put(`/sessions/${open.session._id}/cancel`); state.reload(); }} />}
    </>
  );
}
