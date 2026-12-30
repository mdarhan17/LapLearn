// Dashboards, calendar and quick search
import {
  Application, Assignment, Conversation, Course, Enrollment, Internship, InternTask, LessonProgress, LiveSession, Message, Payment, Quiz, QuizAttempt, Submission, User,
} from '../models/index.js';
import { ACTIVE_ENROLLMENT } from '../utils/access.js';
import { env } from '../config/env.js';
import { contains, sameId } from '../utils/helpers.js';
import { currentStreak } from '../utils/points.js';
import { getAttendance, getCourseProgress } from '../utils/progress.js';

// Creates the last six months, so months without data show as 0.
function lastSixMonths() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, month: date.toLocaleString('en-IN', { month: 'short' }) };
  });
}

const byMonth = (field) => ({ $dateToString: { format: '%Y-%m', date: field, timezone: env.timezone } });

async function adminDashboard() {
  const months = lastSixMonths();
  const from = new Date(`${months[0].key}-01`);
  const [students, trainers, courses, internships, pendingEnrollments, pendingApplications, enrollments, revenue, [money], recent] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'trainer' }),
    Course.countDocuments({ status: 'published' }),
    Internship.countDocuments({ status: 'open' }),
    Enrollment.countDocuments({ status: 'pending' }),
    Application.countDocuments({ status: 'Applied' }),
    Enrollment.aggregate([{ $match: { createdAt: { $gte: from } } }, { $group: { _id: byMonth('$createdAt'), value: { $sum: 1 } } }]),
    Payment.aggregate([{ $unwind: '$entries' }, { $match: { 'entries.date': { $gte: from } } }, { $group: { _id: byMonth('$entries.date'), value: { $sum: '$entries.amount' } } }]),
    Payment.aggregate([{ $group: { _id: null, paid: { $sum: '$paid' }, amount: { $sum: '$amount' } } }]),
    Enrollment.find({ status: 'pending' }).sort('createdAt').limit(5).populate('student', 'name avatar').populate('course', 'title').populate('batch', 'name'),
  ]);
  const fill = (rows) => months.map(({ key, month }) => ({ month, value: rows.find((row) => row._id === key)?.value || 0 }));
  return {
    counts: { students, trainers, courses, internships, revenue: money?.paid || 0, due: (money?.amount || 0) - (money?.paid || 0), pendingEnrollments, pendingApplications },
    enrollmentChart: fill(enrollments),
    revenueChart: fill(revenue),
    pending: recent,
  };
}

async function trainerDashboard(user) {
  const courses = await Course.find({ trainer: user._id }).select('title category status ratingAverage').lean();
  const courseIds = courses.map((course) => course._id);
  const internships = await Internship.find({ mentor: user._id }).distinct('_id');
  const now = new Date();
  const dayStart = new Date(new Date().setHours(0, 0, 0, 0));
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const chats = await Conversation.find({ trainer: user._id }).distinct('_id');
  const [students, sessions, submissions, unread, interns, newApplications] = await Promise.all([
    Enrollment.find({ course: { $in: courseIds }, status: { $in: ACTIVE_ENROLLMENT } }).distinct('student'),
    LiveSession.find({ course: { $in: courseIds }, status: 'scheduled', startAt: { $gte: dayStart, $lt: dayEnd } }).sort('startAt').populate('course', 'title').populate('batch', 'name'),
    Submission.find({ course: { $in: courseIds }, status: 'submitted' }).sort('submittedAt').limit(6).populate('student', 'name avatar').populate('assignment', 'title').populate('course', 'title'),
    Message.countDocuments({ conversation: { $in: chats }, sender: { $ne: user._id }, seenAt: null }),
    Application.countDocuments({ internship: { $in: internships }, status: { $in: ['Selected', 'Ongoing'] } }),
    Application.countDocuments({ internship: { $in: internships }, status: 'Applied' }),
  ]);
  const toReview = await Submission.countDocuments({ course: { $in: courseIds }, status: 'submitted' });
  const next = await LiveSession.findOne({ course: { $in: courseIds }, status: 'scheduled', startAt: { $gt: now } }).sort('startAt').populate('course', 'title');
  return { counts: { courses: courses.length, students: students.length, toReview, unread, interns, newApplications }, courses, sessions, submissions, nextSession: next };
}

async function studentDashboard(user) {
  const enrollments = await Enrollment.find({ student: user._id }).populate('course', 'title category trainer').sort('-updatedAt').lean();
  const active = enrollments.filter((item) => ACTIVE_ENROLLMENT.includes(item.status));
  const courses = [];
  for (const { course, status } of active) {
    courses.push({ course, status, progress: await getCourseProgress(user._id, course._id), attendance: await getAttendance(user._id, course._id) });
  }
  // The course with the newest finished lesson comes first
  const latest = await LessonProgress.aggregate([{ $match: { student: user._id, completed: true } }, { $group: { _id: '$course', at: { $max: '$completedAt' } } }]);
  const lastDone = (item) => latest.find((row) => sameId(row._id, item.course))?.at || 0;
  courses.sort((a, b) => lastDone(b) - lastDone(a) || b.progress.lessonsDone - a.progress.lessonsDone);

  const now = new Date();
  const courseIds = active.map((item) => item.course._id);
  const running = await Application.find({ student: user._id, status: { $in: ['Selected', 'Ongoing'] } }).distinct('_id');
  const [sessions, assignments, done, results, tasks, applications] = await Promise.all([
    LiveSession.find({ batch: { $in: active.map((item) => item.batch) }, status: 'scheduled', startAt: { $gt: new Date(now - 60 * 60 * 1000) } }).sort('startAt').limit(4).select('-link').populate('course', 'title'),
    Assignment.find({ course: { $in: courseIds } }).sort('dueAt').populate('course', 'title').lean(),
    Submission.find({ student: user._id, status: { $ne: 'returned' } }).distinct('assignment'),
    QuizAttempt.find({ student: user._id, status: 'submitted' }).sort('-submittedAt').limit(4).select('-answers').populate('quiz', 'title'),
    InternTask.find({ application: { $in: running }, status: { $in: ['assigned', 'changes'] } }).sort('dueAt').lean(),
    Application.countDocuments({ student: user._id }),
  ]);
  const deadlines = [
    ...assignments.filter((item) => !done.some((id) => sameId(id, item))).map((item) => ({ _id: item._id, title: item.title, place: item.course.title, dueAt: item.dueAt, link: `/app/courses/${item.course._id}/assignments` })),
    ...tasks.map((item) => ({ _id: item._id, title: item.title, place: 'Internship', dueAt: item.dueAt, link: `/app/applications/${item.application}` })),
  ].sort((a, b) => a.dueAt - b.dueAt);
  return { courses, waiting: enrollments.filter((item) => item.status === 'pending').length, sessions, deadlines: deadlines.slice(0, 6), results, applications, xp: user.xp, streak: currentStreak(user) };
}

export async function dashboard(req, res) {
  const build = { admin: adminDashboard, trainer: trainerDashboard, student: studentDashboard }[req.user.role];
  res.json(await build(req.user));
}

// Extra feature: one calendar with live sessions, deadlines and internship tasks.
export async function calendar(req, res) {
  const from = new Date(req.query.from);
  const to = new Date(req.query.to);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to - from > 50 * 24 * 60 * 60 * 1000) return res.status(400).json({ message: 'Choose a valid month.' });
  const range = { $gte: from, $lt: to };
  const { user } = req;
  const sessionFilter = { startAt: range, status: 'scheduled' };
  const dueFilter = { dueAt: range };
  const taskFilter = { dueAt: range };
  if (user.role === 'student') {
    const rows = await Enrollment.find({ student: user._id, status: { $in: ACTIVE_ENROLLMENT } });
    sessionFilter.batch = { $in: rows.map((row) => row.batch) };
    dueFilter.course = { $in: rows.map((row) => row.course) };
    taskFilter.application = { $in: await Application.find({ student: user._id }).distinct('_id') };
  }
  if (user.role === 'trainer') {
    const own = await Course.find({ trainer: user._id }).distinct('_id');
    sessionFilter.course = { $in: own };
    dueFilter.course = { $in: own };
    taskFilter.application = { $in: await Application.find({ internship: { $in: await Internship.find({ mentor: user._id }).distinct('_id') } }).distinct('_id') };
  }
  const [sessions, assignments, tasks] = await Promise.all([
    LiveSession.find(sessionFilter).select('title startAt course').populate('course', 'title'),
    Assignment.find(dueFilter).select('title dueAt course').populate('course', 'title'),
    InternTask.find(taskFilter).select('title dueAt application'),
  ]);
  res.json(
    [
      ...sessions.map((item) => ({ _id: item._id, kind: 'session', title: item.title, place: item.course.title, at: item.startAt, link: '/app/sessions' })),
      ...assignments.map((item) => ({ _id: item._id, kind: 'assignment', title: item.title, place: item.course.title, at: item.dueAt, link: `/app/courses/${item.course._id}/assignments` })),
      ...tasks.map((item) => ({ _id: item._id, kind: 'task', title: item.title, place: 'Internship', at: item.dueAt, link: `/app/applications/${item.application}` })),
    ].sort((a, b) => a.at - b.at)
  );
}

// Extra feature: quick search (Ctrl + K). Each role finds only what it may open.
export async function search(req, res) {
  const { user } = req;
  const query = String(req.query.q || '').trim();
  if (query.length < 2) return res.json([]);
  const text = contains(query);
  const mine = user.role === 'student' ? (await Enrollment.find({ student: user._id, status: { $in: ACTIVE_ENROLLMENT } }).distinct('course')).map(String) : [];
  const courseFilter = { title: text };
  if (user.role === 'student') courseFilter.$or = [{ status: 'published' }, { _id: { $in: mine } }];
  if (user.role === 'trainer') courseFilter.trainer = user._id;
  const internshipFilter = { title: text };
  if (user.role === 'student') internshipFilter.status = 'open';
  if (user.role === 'trainer') internshipFilter.mentor = user._id;

  const [courses, internships, people, quizzes] = await Promise.all([
    Course.find(courseFilter).limit(6).select('title category'),
    Internship.find(internshipFilter).limit(4).select('title domain'),
    user.role === 'admin' ? User.find({ $or: [{ name: text }, { email: text }] }).limit(5).select('name role') : [],
    user.role === 'student' ? Quiz.find({ title: text, published: true, course: { $in: mine } }).limit(4).select('title course') : [],
  ]);
  const openCourse = (id) => (user.role !== 'student' || mine.includes(String(id)) ? `/app/courses/${id}` : `/courses/${id}`);
  res.json([
    ...courses.map((item) => ({ id: item._id, title: item.title, kind: 'Course', link: openCourse(item._id) })),
    ...quizzes.map((item) => ({ id: item._id, title: item.title, kind: 'Quiz', link: `/app/courses/${item.course}/quizzes` })),
    ...internships.map((item) => ({ id: item._id, title: item.title, kind: 'Internship', link: user.role === 'student' ? `/internships/${item._id}` : '/app/internships' })),
    ...people.map((item) => ({ id: item._id, title: item.name, kind: item.role, link: `/app/users?search=${encodeURIComponent(item.name)}` })),
  ]);
}
