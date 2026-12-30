// Six reports. Each one returns columns and rows, so the page and the CSV use the same data.
import { Application, Attendance, Enrollment, InternTask, Payment, QuizAttempt, User, WorkLog } from '../models/index.js';
import { dayText } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { getCourseProgress } from '../utils/progress.js';

const day = (date) => (date ? dayText(new Date(date)) : '');

const REPORTS = {
  students: async (range) => ({
    columns: ['Name', 'Email', 'Phone', 'College', 'Department', 'Year', 'Register number', 'Active', 'XP', 'Joined'],
    rows: (await User.find({ role: 'student', createdAt: range }).sort('name')).map((u) => [u.name, u.email, u.phone, u.college, u.department, u.year, u.usn, u.isActive ? 'Yes' : 'No', u.xp, day(u.createdAt)]),
  }),

  enrollments: async (range) => {
    const list = await Enrollment.find({ createdAt: range }).sort('-createdAt').populate('student', 'name email').populate('course', 'title').populate('batch', 'name').lean();
    const rows = [];
    for (const e of list) {
      const { percent, lapsDone, lapsTotal } = await getCourseProgress(e.student._id, e.course._id);
      rows.push([e.student.name, e.student.email, e.course.title, e.batch.name, e.status, `${lapsDone} of ${lapsTotal}`, percent, day(e.createdAt)]);
    }
    return { columns: ['Student', 'Email', 'Course', 'Batch', 'Status', 'Laps', 'Progress %', 'Requested on'], rows };
  },

  attendance: async (range) => {
    const list = await Attendance.find().populate({ path: 'session', match: { startAt: range, status: 'scheduled' }, select: 'title' }).populate('student', 'name email').populate('course', 'title').lean();
    const groups = {};
    list.filter((a) => a.session).forEach((a) => {
      const key = `${a.student._id}-${a.course._id}`;
      groups[key] ??= { student: a.student, course: a.course, present: 0, late: 0, absent: 0 };
      groups[key][a.status] += 1;
    });
    return {
      columns: ['Student', 'Email', 'Course', 'Present', 'Late', 'Absent', 'Attendance %'],
      rows: Object.values(groups)
        .sort((a, b) => a.student.name.localeCompare(b.student.name))
        .map((g) => [g.student.name, g.student.email, g.course.title, g.present, g.late, g.absent, Math.round(((g.present + g.late) / (g.present + g.late + g.absent)) * 100)]),
    };
  },

  quizzes: async (range) => ({
    columns: ['Student', 'Quiz', 'Course', 'Attempt', 'Score', 'Percent', 'Passed', 'Status', 'Date'],
    rows: (await QuizAttempt.find({ startedAt: range, status: { $ne: 'running' } }).sort('-startedAt').populate('student', 'name').populate('quiz', 'title questions').populate('course', 'title')).map((a) => [
      a.student.name, a.quiz.title, a.course.title, a.attemptNo, `${a.score} of ${a.quiz.questions.length}`, a.percent, a.passed ? 'Yes' : 'No', a.status, day(a.startedAt),
    ]),
  }),

  internships: async (range) => {
    const list = await Application.find({ createdAt: range }).sort('-createdAt').populate('student', 'name email').populate('internship', 'title domain');
    const rows = [];
    for (const a of list) {
      const [total, approved, logs] = await Promise.all([InternTask.countDocuments({ application: a._id }), InternTask.countDocuments({ application: a._id, status: 'approved' }), WorkLog.countDocuments({ application: a._id })]);
      rows.push([a.student.name, a.student.email, a.internship.title, a.internship.domain, a.status, `${approved} of ${total}`, logs, a.score ?? '', day(a.createdAt)]);
    }
    return { columns: ['Student', 'Email', 'Internship', 'Domain', 'Status', 'Tasks approved', 'Work logs', 'Score', 'Applied on'], rows };
  },

  revenue: async (range) => {
    const list = await Payment.find({ 'entries.0': { $exists: true } }).populate('student', 'name email');
    const rows = list
      .flatMap((p) => p.entries.filter((e) => e.date >= range.$gte && e.date <= range.$lte).map((e) => ({ p, e })))
      .sort((a, b) => b.e.date - a.e.date)
      .map(({ p, e }) => [e.receiptNo, p.student.name, p.student.email, p.title, e.method, e.reference, e.amount, day(e.date)]);
    return { columns: ['Receipt', 'Student', 'Email', 'For', 'Method', 'Reference', 'Amount', 'Date'], rows, total: rows.reduce((sum, row) => sum + row[6], 0) };
  },
};

// Quotes every value. A value that starts with = + - @ could run as an Excel formula, so ' is added.
function toCsv({ columns, rows }) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return '\uFEFF' + [columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}

export async function report(req, res) {
  const build = Object.hasOwn(REPORTS, req.params.type) && REPORTS[req.params.type];
  if (!build) throw new HttpError(404, 'This report does not exist.');
  const from = req.query.from ? new Date(req.query.from) : new Date(0);
  const to = req.query.to ? new Date(req.query.to) : new Date('2999-12-31');
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new HttpError(400, 'Choose valid dates.');
  if (from > to) throw new HttpError(400, 'The first date must be before the last date.');

  const result = await build({ $gte: from, $lte: to });
  if (req.query.format === 'csv') {
    res.setHeader('Content-Disposition', `attachment; filename="laplearn-${req.params.type}.csv"`);
    return res.type('text/csv').send(toCsv(result));
  }
  res.json(result);
}
