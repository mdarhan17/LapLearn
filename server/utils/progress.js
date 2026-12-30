// Calculations for laps, attendance and certificate rules.
import { Lap, Lesson, LessonProgress, Attendance, LiveSession, Assignment, Submission, Quiz, QuizAttempt } from '../models/index.js';

// Lap progress of one student in one course.
export async function getCourseProgress(studentId, courseId) {
  const [laps, lessons, doneIds] = await Promise.all([
    Lap.find({ course: courseId }).sort('order').lean(),
    Lesson.find({ course: courseId }).sort('order').select('title lap order minutes').lean(),
    LessonProgress.find({ student: studentId, course: courseId, completed: true }).distinct('lesson'),
  ]);
  const done = new Set(doneIds.map(String));

  let nextLesson = null;
  const lapList = laps.map((lap) => {
    const own = lessons.filter((lesson) => String(lesson.lap) === String(lap._id));
    const finished = own.filter((lesson) => done.has(String(lesson._id))).length;
    if (!nextLesson) nextLesson = own.find((lesson) => !done.has(String(lesson._id))) || null;
    return { _id: lap._id, title: lap.title, total: own.length, done: finished, completed: own.length > 0 && finished === own.length };
  });

  const lessonsTotal = lessons.length;
  const lessonsDone = lessons.filter((lesson) => done.has(String(lesson._id))).length;
  return {
    laps: lapList,
    lapsTotal: laps.length,
    lapsDone: lapList.filter((lap) => lap.completed).length,
    lessonsTotal,
    lessonsDone,
    percent: lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : 0,
    nextLesson,
  };
}

// Present and late both count as attended. Returns percent = null when nothing is marked yet.
export async function getAttendance(studentId, courseId) {
  const cancelled = await LiveSession.find({ course: courseId, status: 'cancelled' }).distinct('_id');
  const rows = await Attendance.find({ student: studentId, course: courseId, session: { $nin: cancelled } }).lean();
  const count = (status) => rows.filter((row) => row.status === status).length;
  const present = count('present');
  const late = count('late');
  return {
    present,
    late,
    absent: count('absent'),
    total: rows.length,
    percent: rows.length ? Math.round(((present + late) / rows.length) * 100) : null,
  };
}

// Checks every certificate rule and tells the student what is missing.
export async function checkCertificateRules(studentId, course) {
  const [progress, attendance] = await Promise.all([getCourseProgress(studentId, course._id), getAttendance(studentId, course._id)]);

  const rules = [
    {
      label: 'Complete all laps',
      ok: progress.lessonsTotal > 0 && progress.percent === 100,
      detail: `${progress.lapsDone} of ${progress.lapsTotal} laps completed`,
    },
    {
      label: `At least ${course.minAttendance}% attendance`,
      ok: attendance.percent === null ? true : attendance.percent >= course.minAttendance,
      detail: attendance.percent === null ? 'No attendance marked yet' : `Your attendance is ${attendance.percent}%`,
    },
  ];

  if (course.requireAssignments) {
    const assignments = await Assignment.find({ course: course._id }).distinct('_id');
    const passed = await Submission.countDocuments({ assignment: { $in: assignments }, student: studentId, status: 'graded', passed: true });
    rules.push({ label: 'Pass all assignments', ok: passed >= assignments.length, detail: `${passed} of ${assignments.length} passed` });
  }
  if (course.requireQuizzes) {
    const quizzes = await Quiz.find({ course: course._id, published: true }).distinct('_id');
    const passed = await QuizAttempt.find({ quiz: { $in: quizzes }, student: studentId, passed: true }).distinct('quiz');
    rules.push({ label: 'Pass all quizzes', ok: passed.length >= quizzes.length, detail: `${passed.length} of ${quizzes.length} passed` });
  }
  return { eligible: rules.every((rule) => rule.ok), rules, progress, attendance };
}
