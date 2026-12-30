import { Attendance, Batch, Course, Enrollment, LiveSession } from '../models/index.js';
import { ACTIVE_ENROLLMENT, getManagedCourse, getOpenCourse } from '../utils/access.js';
import { niceDateTime } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify, studentsOfBatch } from '../utils/notify.js';
import { getAttendance } from '../utils/progress.js';

const JOIN_EARLY_MS = 10 * 60 * 1000;

const endOf = (session) => new Date(session.startAt.getTime() + session.durationMin * 60 * 1000);

// Adds upcoming / live / past / cancelled. The link is hidden from students until 10 minutes before the start.
function describe(session, isStudent) {
  const now = Date.now();
  const start = session.startAt.getTime();
  const end = endOf(session).getTime();
  let state = 'upcoming';
  if (session.status === 'cancelled') state = 'cancelled';
  else if (now >= end) state = 'past';
  else if (now >= start) state = 'live';
  const canJoin = session.status === 'scheduled' && now >= start - JOIN_EARLY_MS && now < end;
  const data = session.toObject();
  if (isStudent) delete data.link;
  return { ...data, state, canJoin, joinOpensAt: new Date(start - JOIN_EARLY_MS) };
}

export async function listSessions(req, res) {
  const filter = {};
  if (req.query.course) {
    await getOpenCourse(req.user, req.query.course);
    filter.course = req.query.course;
  }
  if (req.user.role === 'student') {
    const enrollments = await Enrollment.find({ student: req.user._id, status: { $in: ACTIVE_ENROLLMENT } });
    filter.batch = { $in: enrollments.map((item) => item.batch) };
  } else if (req.user.role === 'trainer' && !filter.course) {
    filter.course = { $in: await Course.find({ trainer: req.user._id }).distinct('_id') };
  }
  const sessions = await LiveSession.find(filter).sort('-startAt').limit(200).populate('course', 'title category').populate('batch', 'name');
  const mine = req.user.role === 'student' ? await Attendance.find({ student: req.user._id, session: { $in: sessions.map((s) => s._id) } }) : [];
  res.json(
    sessions.map((session) => ({
      ...describe(session, req.user.role === 'student'),
      myAttendance: mine.find((row) => String(row.session) === String(session._id))?.status,
    }))
  );
}

async function checkBatch(batchId, courseId) {
  if (!(await Batch.exists({ _id: batchId, course: courseId }))) throw new HttpError(400, 'Choose a batch of this course.');
}

export async function createSession(req, res) {
  const course = await getManagedCourse(req.user, req.body.course);
  await checkBatch(req.body.batch, course._id);
  if (req.body.startAt < new Date()) throw new HttpError(400, 'Choose a time in the future.');
  const session = await LiveSession.create(req.body);
  await notify(await studentsOfBatch(session.batch), { type: 'session', title: `Live class: ${session.title}`, text: niceDateTime(session.startAt), link: '/app/sessions' });
  res.status(201).json(session);
}

async function findSession(req) {
  const session = await LiveSession.findById(req.params.id);
  if (!session) throw new HttpError(404, 'Session not found.');
  await getManagedCourse(req.user, session.course);
  return session;
}

// Edit or reschedule. Students are told when the time changes.
export async function updateSession(req, res) {
  const session = await findSession(req);
  if (session.status === 'cancelled') throw new HttpError(400, 'A cancelled session cannot be changed.');
  await checkBatch(req.body.batch, session.course);
  const timeChanged = req.body.startAt.getTime() !== session.startAt.getTime();
  if (timeChanged && req.body.startAt < new Date()) throw new HttpError(400, 'Choose a time in the future.');
  Object.assign(session, { ...req.body, course: session.course });
  if (timeChanged) session.reminderSent = false;
  await session.save();
  if (timeChanged) {
    await notify(await studentsOfBatch(session.batch), { type: 'session', title: `New time: ${session.title}`, text: niceDateTime(session.startAt), link: '/app/sessions' });
  }
  res.json(session);
}

export async function cancelSession(req, res) {
  const session = await findSession(req);
  if (endOf(session) < new Date()) throw new HttpError(400, 'This session is already over.');
  session.status = 'cancelled';
  await session.save();
  await notify(await studentsOfBatch(session.batch), { type: 'session', title: `Cancelled: ${session.title}`, text: `The class of ${niceDateTime(session.startAt)} will not take place.`, link: '/app/sessions' });
  res.json(session);
}

export async function setRecording(req, res) {
  const session = await findSession(req);
  session.recordingUrl = req.body.recordingUrl;
  await session.save();
  res.json(session);
}

// Gives the meeting link. The time rule is checked here on the server.
export async function joinSession(req, res) {
  const session = await LiveSession.findById(req.params.id);
  if (!session) throw new HttpError(404, 'Session not found.');
  const { manager, enrollment } = await getOpenCourse(req.user, session.course);
  if (!manager && String(enrollment.batch) !== String(session.batch)) throw new HttpError(403, 'This session is for another batch.');
  const { state, canJoin, joinOpensAt } = describe(session);
  if (state === 'cancelled') throw new HttpError(400, 'This session was cancelled.');
  if (state === 'past') throw new HttpError(400, 'This session is over.');
  if (!canJoin) throw new HttpError(403, `You can join from ${niceDateTime(joinOpensAt)}.`);
  res.json({ link: session.link });
}

// ---------- Attendance ----------

export async function readAttendance(req, res) {
  const session = await findSession(req);
  const [rows, marks] = await Promise.all([
    Enrollment.find({ batch: session.batch, status: { $in: ACTIVE_ENROLLMENT } }).populate('student', 'name avatar usn').lean(),
    Attendance.find({ session: session._id }).lean(),
  ]);
  res.json({
    session,
    students: rows.map(({ student }) => ({ ...student, status: marks.find((mark) => String(mark.student) === String(student._id))?.status || '' })),
  });
}

export async function saveAttendance(req, res) {
  const session = await findSession(req);
  if (session.status === 'cancelled') throw new HttpError(400, 'This session was cancelled.');
  if (session.startAt > new Date()) throw new HttpError(400, 'You can mark attendance after the session starts.');
  const allowed = (await studentsOfBatch(session.batch)).map(String);
  const marks = req.body.marks.filter((mark) => allowed.includes(mark.student));
  if (marks.length) {
    await Attendance.bulkWrite(
      marks.map((mark) => ({
        updateOne: { filter: { session: session._id, student: mark.student }, update: { $set: { course: session.course, status: mark.status } }, upsert: true },
      }))
    );
  }
  res.json({ message: `Attendance saved for ${marks.length} students.` });
}

export async function myAttendance(req, res) {
  const enrollments = await Enrollment.find({ student: req.user._id, status: { $in: ACTIVE_ENROLLMENT } }).populate('course', 'title minAttendance');
  res.json(await Promise.all(enrollments.map(async ({ course }) => ({ course, ...(await getAttendance(req.user._id, course._id)) }))));
}
