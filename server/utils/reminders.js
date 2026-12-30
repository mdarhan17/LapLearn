// Runs every minute and sends reminders for live sessions and deadlines.
import { LiveSession, Assignment, Submission } from '../models/index.js';
import { notify, studentsOfBatch, studentsOfCourse } from './notify.js';
import { niceDateTime } from './helpers.js';

export async function sendReminders() {
  const now = new Date();
  const inHalfHour = new Date(now.getTime() + 30 * 60 * 1000);
  const inOneDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const sessions = await LiveSession.find({ status: 'scheduled', reminderSent: false, startAt: { $gt: now, $lte: inHalfHour } });
  for (const session of sessions) {
    await LiveSession.updateOne({ _id: session._id }, { reminderSent: true });
    await notify(await studentsOfBatch(session.batch), {
      type: 'session',
      title: `Starting soon: ${session.title}`,
      text: `Live class at ${niceDateTime(session.startAt)}`,
      link: '/app/sessions',
    });
  }

  const assignments = await Assignment.find({ reminderSent: false, dueAt: { $gt: now, $lte: inOneDay } });
  for (const assignment of assignments) {
    await Assignment.updateOne({ _id: assignment._id }, { reminderSent: true });
    const finished = (await Submission.find({ assignment: assignment._id }).distinct('student')).map(String);
    const waiting = (await studentsOfCourse(assignment.course)).filter((id) => !finished.includes(String(id)));
    await notify(waiting, {
      type: 'assignment',
      title: `Due soon: ${assignment.title}`,
      text: `Submit before ${niceDateTime(assignment.dueAt)}`,
      link: `/app/courses/${assignment.course}/assignments`,
    });
  }
}

export function startReminders() {
  const run = () => sendReminders().catch((error) => console.error('Reminder error:', error.message));
  run();
  return setInterval(run, 60 * 1000);
}
