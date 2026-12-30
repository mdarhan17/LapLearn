// One internship application: status, offer letter, tasks, work logs, report and evaluation
import { Download, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { celebrate } from '../../components/Confetti.jsx';
import Doodle from '../../components/Doodle.jsx';
import { FormModal } from '../../components/Form.jsx';
import { Badge, Button, Card, Confirm, Empty, FileLink, Load, PageHead, Person, Status } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api, { download } from '../../services/api.js';
import { niceDate, timeLeft } from '../../utils/format.js';

const PATH = ['Applied', 'Shortlisted', 'Selected', 'Ongoing', 'Completed'];
const NEXT = {
  Applied: [['Shortlisted', 'Shortlist', 'soft'], ['Selected', 'Select', 'main'], ['Rejected', 'Reject', 'bad']],
  Shortlisted: [['Selected', 'Select', 'main'], ['Rejected', 'Reject', 'bad']],
  Selected: [['Ongoing', 'Start internship', 'main'], ['Rejected', 'Reject', 'bad']],
  Ongoing: [['Completed', 'Complete and issue certificate', 'main']],
};

function StatusTrack({ application }) {
  if (application.status === 'Rejected') return <div className="flex items-center gap-4"><Doodle name="cloud" size={80} mood="sad" /><p>This application was not selected. Other internships are open for you.</p></div>;
  const done = application.history.map((item) => item.status);
  const current = PATH.indexOf(application.status);
  return (
    <ol className="grid grid-cols-5 gap-1.5">
      {PATH.map((name, i) => {
        const item = application.history.find((entry) => entry.status === name);
        const reached = done.includes(name) || i <= current;
        return (
          <li key={name} className="text-center text-[0.72rem] font-semibold sm:text-sm" aria-current={i === current ? 'step' : undefined}>
            <span className={`mb-1.5 block h-3 rounded-full ${reached ? 'bg-gradient-to-r from-[#8a2be2] to-[#ff8a2a] shadow-[0_0_14px_#e83e9c88]' : 'bg-violet/20'}`} />
            {name}<span className="block font-normal text-soft">{item && niceDate(item.at)}</span>
          </li>
        );
      })}
    </ol>
  );
}

const WorkLink = ({ href }) => (href ? <a className="link inline-flex max-w-full items-center gap-1 break-all" href={href} target="_blank" rel="noopener noreferrer">{href}<ExternalLink size={14} className="shrink-0" aria-hidden="true" /></a> : null);

export default function ApplicationRoom() {
  const { id } = useParams();
  const toast = useToast();
  const state = useFetch(`/applications/${id}`);
  const [form, setForm] = useState(null); // open form: { title, fields, save, initial, submitText }
  const [ask, setAsk] = useState(null); // open question before a status change

  const send = (method, url, message) => async (values) => {
    await api[method](url, values);
    toast.success(message);
    state.reload();
  };
  const getOffer = () => download(`/applications/${id}/offer-letter`).catch((error) => toast.error(error.message));

  return (
    <Load state={state}>
      {({ application, manager, tasks, logs }) => {
        const { internship, student, status } = application;
        const running = ['Selected', 'Ongoing'].includes(status);
        const started = running || status === 'Completed';

        const taskForm = { title: 'New task', save: send('post', `/applications/${id}/tasks`, 'Task assigned.'), submitText: 'Assign', fields: [{ name: 'kind', label: 'Type', type: 'select', required: true, half: true, options: [['task', 'Task'], ['project', 'Project']], value: 'task' }, { name: 'dueAt', label: 'Deadline', type: 'datetime', required: true, half: true }, { name: 'title', label: 'Title', required: true }, { name: 'description', label: 'Description', type: 'textarea' }] };
        const logForm = { title: 'New work log', save: send('post', `/applications/${id}/logs`, 'Work log saved.'), submitText: 'Save log', fields: [{ name: 'period', label: 'Type', type: 'select', required: true, half: true, options: [['daily', 'Daily'], ['weekly', 'Weekly']], value: 'daily' }, { name: 'date', label: 'Date', type: 'date', required: true, half: true, value: new Date() }, { name: 'hours', label: 'Hours', type: 'number', step: 0.5, min: 0.5, max: 100, required: true, half: true }, { name: 'text', label: 'What did you do?', type: 'textarea', required: true, hint: 'At least 10 characters' }, { name: 'githubLink', label: 'GitHub link', type: 'url' }] };
        const reportForm = { title: 'Final report', save: send('post', `/applications/${id}/report`, 'Report submitted.'), submitText: 'Submit report', initial: application, fields: [{ name: 'file', label: 'Report file', type: 'file', required: !application.finalReport, accept: '.pdf,.doc,.docx,.zip' }, { name: 'githubLink', label: 'GitHub link of the project', type: 'url' }] };
        const evaluationForm = { title: 'Evaluation', save: send('put', `/applications/${id}/evaluation`, 'Evaluation saved.'), initial: application, fields: [{ name: 'score', label: 'Score out of 100', type: 'number', min: 0, max: 100, required: true }, { name: 'evaluation', label: 'Comments', type: 'textarea', required: true }] };

        return (
          <>
            <PageHead title={internship.title} text={`${internship.domain}, ${internship.durationWeeks} weeks, ${internship.mode}. Mentor: ${internship.mentor?.name}`} doodle="bag">
              <Status value={status} />
              {application.offerNumber && status !== 'Rejected' && <Button kind="soft" icon={Download} onClick={getOffer}>Offer letter</Button>}
            </PageHead>

            <div className="grid gap-5 lg:grid-cols-[1fr_330px]">
              <div className="grid min-w-0 content-start gap-5">
                <Card>
                  <StatusTrack application={application} />
                  {manager && NEXT[status] && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {NEXT[status].map(([next, text, kind]) => <Button key={next} kind={kind} onClick={() => setAsk({ next, text, kind })}>{text}</Button>)}
                    </div>
                  )}
                </Card>

                {started && (
                  <Card>
                    <div className="mb-1 flex items-center justify-between gap-3"><h2 className="text-xl">Tasks and projects</h2>{manager && running && <Button size="sm" icon={Plus} onClick={() => setForm(taskForm)}>Assign</Button>}</div>
                    <ul className="row-line">
                      {tasks.map((task) => (
                        <li key={task._id} className="grid gap-2 py-4">
                          <div className="flex flex-wrap items-center gap-2"><strong className="text-lg">{task.title}</strong>{task.kind === 'project' && <Badge>Project</Badge>}<Status value={task.status === 'approved' ? 'approved' : task.status}>{{ assigned: 'To do', submitted: 'Submitted', approved: 'Approved', changes: 'Changes needed' }[task.status]}</Status></div>
                          {task.description && <p>{task.description}</p>}
                          <p className="text-sm text-soft">Due {niceDate(task.dueAt)}{['assigned', 'changes'].includes(task.status) && `, ${timeLeft(task.dueAt)}`}</p>
                          <WorkLink href={task.workLink} />
                          {task.workNote && <p className="rounded-2xl bg-violet/10 px-3 py-2">{task.workNote}</p>}
                          {task.feedback && <p className="rounded-2xl bg-orange/15 px-3 py-2"><strong>Mentor:</strong> {task.feedback}</p>}
                          <div className="flex gap-2 empty:hidden">
                            {!manager && running && task.status !== 'approved' && <Button size="sm" onClick={() => setForm({ title: `Submit: ${task.title}`, initial: task, submitText: 'Submit', save: send('put', `/tasks/${task._id}/submit`, 'Work submitted.'), fields: [{ name: 'workLink', label: 'Link to your work', type: 'url', placeholder: 'https://github.com/...' }, { name: 'workNote', label: 'Note', type: 'textarea' }] })}>{task.status === 'submitted' ? 'Change submission' : 'Submit work'}</Button>}
                            {manager && running && task.status === 'submitted' && <Button size="sm" onClick={() => setForm({ title: `Review: ${task.title}`, submitText: 'Send review', save: send('put', `/tasks/${task._id}/review`, 'Review sent.'), fields: [{ name: 'status', label: 'Result', type: 'select', required: true, options: [['approved', 'Approve'], ['changes', 'Ask for changes']] }, { name: 'feedback', label: 'Feedback', type: 'textarea' }] })}>Review</Button>}
                            {manager && running && task.status === 'assigned' && <Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${task.title}`} onClick={() => send('delete', `/tasks/${task._id}`, 'Task deleted.')().catch((e) => toast.error(e.message))} />}
                          </div>
                        </li>
                      ))}
                    </ul>
                    {!tasks.length && <Empty doodle="pencil" title="No tasks yet" text={manager ? 'Assign the first task to begin.' : 'Your mentor will add tasks here.'} />}
                  </Card>
                )}

                {started && (
                  <Card>
                    <div className="mb-1 flex items-center justify-between gap-3"><h2 className="text-xl">Work logs</h2>{!manager && running && <Button size="sm" icon={Plus} onClick={() => setForm(logForm)}>Add log</Button>}</div>
                    <ul className="row-line">
                      {logs.map((log) => (
                        <li key={log._id} className="grid gap-1.5 py-4">
                          <div className="flex flex-wrap items-center gap-2"><strong>{niceDate(log.date)}</strong><Badge tone="plain">{log.period === 'daily' ? 'Daily' : 'Weekly'}</Badge><span className="text-sm text-soft">{log.hours} hours</span>{log.reviewed && <Badge tone="good">Reviewed</Badge>}</div>
                          <p className="whitespace-pre-line">{log.text}</p>
                          <WorkLink href={log.githubLink} />
                          {log.mentorComment && <p className="rounded-2xl bg-orange/15 px-3 py-2"><strong>Mentor:</strong> {log.mentorComment}</p>}
                          {manager && <div><Button size="sm" kind="soft" onClick={() => setForm({ title: 'Comment on work log', initial: log, submitText: 'Save comment', save: send('put', `/logs/${log._id}/comment`, 'Comment saved.'), fields: [{ name: 'mentorComment', label: 'Comment', type: 'textarea', required: true }] })}>{log.reviewed ? 'Edit comment' : 'Review'}</Button></div>}
                        </li>
                      ))}
                    </ul>
                    {!logs.length && <Empty doodle="book" title="No work logs yet" text="Short daily logs make the final report easy." />}
                  </Card>
                )}

                {started && (
                  <Card className="grid gap-3">
                    <h2 className="text-xl">Final report and evaluation</h2>
                    {application.finalReport ? <div className="flex flex-wrap items-center gap-3"><FileLink file={application.finalReport} /><WorkLink href={application.githubLink} /></div> : <p className="text-soft">The final report is not submitted yet.</p>}
                    {application.evaluation && <div className="flex items-center gap-4 rounded-3xl bg-violet/10 p-4"><strong className="font-display text-4xl text-brand">{application.score}</strong><p>{application.evaluation}</p></div>}
                    <div className="flex flex-wrap gap-2 empty:hidden">
                      {!manager && running && <Button size="sm" onClick={() => setForm(reportForm)}>{application.finalReport ? 'Change report' : 'Submit report'}</Button>}
                      {manager && running && <Button size="sm" kind="soft" onClick={() => setForm(evaluationForm)}>{application.evaluation ? 'Edit evaluation' : 'Write evaluation'}</Button>}
                      {!manager && status === 'Completed' && <Button size="sm" to="/app/certificates">See my certificate</Button>}
                    </div>
                  </Card>
                )}
              </div>

              <Card className="grid content-start gap-3 self-start">
                <Person user={student} text={student.email} size={52} />
                <dl className="grid gap-1.5 text-sm">{[['Phone', student.phone], ['College', student.college], ['Department', student.department], ['Year', student.year], ['Register number', student.usn]].filter(([, value]) => value).map(([name, value]) => <div key={name}><dt className="inline text-soft">{name}: </dt><dd className="inline font-semibold">{value}</dd></div>)}</dl>
                <div className="flex flex-wrap gap-1.5">{student.skills?.map((skill) => <Badge key={skill}>{skill}</Badge>)}</div>
                <WorkLink href={student.github} /><WorkLink href={student.linkedin} />
                <FileLink file={application.resume} label="Resume" />
                <div><h3 className="text-lg">Application note</h3><p className="whitespace-pre-line text-soft">{application.note}</p></div>
              </Card>
            </div>

            {form && <FormModal {...form} onSubmit={form.save} onClose={() => setForm(null)} />}
            {ask && <Confirm title={`${ask.text}?`} action={ask.text} kind={ask.kind === 'soft' ? 'main' : ask.kind} text={{ Shortlisted: 'The student is told about the shortlist.', Selected: 'One seat is taken and the offer letter is created.', Rejected: 'The student is told that the application was not selected.', Ongoing: 'The internship starts now.', Completed: 'The certificate is created. The report and the evaluation must be ready.' }[ask.next]} onClose={() => setAsk(null)} onConfirm={async () => { await send('put', `/applications/${id}/status`, `Status changed to ${ask.next}.`)({ status: ask.next }); if (['Selected', 'Completed'].includes(ask.next)) celebrate(); }} />}
          </>
        );
      }}
    </Load>
  );
}
