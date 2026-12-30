import { Course, Quiz, QuizAttempt } from '../models/index.js';
import { getManagedCourse, getOpenCourse } from '../utils/access.js';
import { getPage, pageResult, sameId } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify, studentsOfCourse } from '../utils/notify.js';
import { addXp, XP } from '../utils/points.js';

const GRACE_MS = 10 * 1000; // extra seconds for a slow internet connection

export async function listQuizzes(req, res) {
  const { course, manager } = await getOpenCourse(req.user, req.query.course);
  const quizzes = await Quiz.find({ course: course._id, ...(manager ? {} : { published: true }) }).sort('createdAt').lean();

  const attempts = await QuizAttempt.find({ quiz: { $in: quizzes.map((q) => q._id) }, ...(manager ? {} : { student: req.user._id }) })
    .sort('attemptNo')
    .select('-answers')
    .lean();
  res.json(
    quizzes.map(({ questions, ...quiz }) => {
      const own = attempts.filter((a) => sameId(a.quiz, quiz));
      const data = { ...quiz, questionCount: questions.length };
      // Correct answers go only to the trainer and the admin.
      return manager ? { ...data, questions, attemptCount: own.length } : { ...data, attempts: own };
    })
  );
}

function checkQuestions(questions) {
  questions.forEach((question, index) => {
    if (question.correct >= question.options.length) throw new HttpError(400, `Choose the correct option for question ${index + 1}.`);
  });
}

export async function createQuiz(req, res) {
  await getManagedCourse(req.user, req.body.course);
  checkQuestions(req.body.questions);
  res.status(201).json(await Quiz.create({ ...req.body, published: false }));
}

async function findQuiz(req) {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new HttpError(404, 'Quiz not found.');
  const course = await getManagedCourse(req.user, quiz.course);
  return { quiz, course };
}

export async function updateQuiz(req, res) {
  const { quiz } = await findQuiz(req);
  checkQuestions(req.body.questions);
  const { questions, ...settings } = req.body;
  // Old results would become wrong if questions change after someone tried the quiz.
  const attempted = await QuizAttempt.exists({ quiz: quiz._id });
  const shape = (rows) => JSON.stringify(rows.map((q) => [q.text, [...q.options], q.correct, q.explanation || '']));
  if (attempted && shape(quiz.questions) !== shape(questions)) throw new HttpError(400, 'Students already tried this quiz, so the questions are locked. You can still change the settings.');
  Object.assign(quiz, settings, { course: quiz.course });
  if (!attempted) quiz.questions = questions;
  await quiz.save();
  res.json(quiz);
}

export async function publishQuiz(req, res) {
  const { quiz, course } = await findQuiz(req);
  quiz.published = req.body.published;
  await quiz.save();
  if (quiz.published) {
    await notify(await studentsOfCourse(course._id), { type: 'assignment', title: `New quiz: ${quiz.title}`, text: course.title, link: `/app/courses/${course._id}/quizzes` });
  }
  res.json(quiz);
}

export async function deleteQuiz(req, res) {
  const { quiz } = await findQuiz(req);
  if (await QuizAttempt.exists({ quiz: quiz._id })) throw new HttpError(400, 'Students already tried this quiz. Unpublish it instead.');
  await quiz.deleteOne();
  res.json({ message: 'Quiz deleted.' });
}

// ---------- Taking a quiz ----------

// Closes attempts whose time is over. They get 0 marks.
const closeExpired = (quizId, studentId) =>
  QuizAttempt.updateMany({ quiz: quizId, student: studentId, status: 'running', expiresAt: { $lt: new Date(Date.now() - GRACE_MS) } }, { status: 'expired' });

export async function startQuiz(req, res) {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz || !quiz.published) throw new HttpError(404, 'Quiz not found.');
  const { enrollment } = await getOpenCourse(req.user, quiz.course);
  if (!enrollment) throw new HttpError(403, 'Only students can take a quiz.');
  await closeExpired(quiz._id, req.user._id);

  const attempts = await QuizAttempt.find({ quiz: quiz._id, student: req.user._id });
  let attempt = attempts.find((item) => item.status === 'running'); // continue after a page refresh
  if (!attempt) {
    if (attempts.length >= quiz.attemptLimit) throw new HttpError(403, 'You have used all your attempts.');
    const startedAt = new Date();
    attempt = await QuizAttempt.create({
      quiz: quiz._id,
      course: quiz.course,
      student: req.user._id,
      attemptNo: attempts.length + 1,
      startedAt,
      expiresAt: new Date(startedAt.getTime() + quiz.timeLimitMin * 60 * 1000),
    });
  }
  res.json({
    attemptId: attempt._id,
    attemptNo: attempt.attemptNo,
    // Seconds, not a clock time, so a wrong clock on the phone does not matter.
    secondsLeft: Math.max(0, Math.round((attempt.expiresAt - Date.now()) / 1000)),
    quiz: { _id: quiz._id, title: quiz.title, course: quiz.course, timeLimitMin: quiz.timeLimitMin, passPercent: quiz.passPercent, attemptLimit: quiz.attemptLimit },
    // The correct answers are not sent here.
    questions: quiz.questions.map(({ _id, text, options }) => ({ _id, text, options })),
  });
}

export async function submitQuiz(req, res) {
  const attempt = await QuizAttempt.findOne({ _id: req.params.attemptId, student: req.user._id });
  if (!attempt) throw new HttpError(404, 'Attempt not found.');
  await closeExpired(attempt.quiz, req.user._id);

  const quiz = await Quiz.findById(attempt.quiz);
  const answers = quiz.questions.map((_, index) => req.body.answers[index] ?? -1);
  const score = quiz.questions.filter((question, index) => question.correct === answers[index]).length;
  const percent = Math.round((score / quiz.questions.length) * 100);

  // Only a running attempt can be submitted, and only once.
  const saved = await QuizAttempt.findOneAndUpdate(
    { _id: attempt._id, status: 'running' },
    { answers, score, percent, passed: percent >= quiz.passPercent, status: 'submitted', submittedAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!saved) {
    const now = await QuizAttempt.findById(attempt._id);
    throw new HttpError(400, now.status === 'expired' ? 'The time is over. This attempt was closed.' : 'This attempt was already submitted.');
  }
  let xp = 0;
  if (saved.passed && (await QuizAttempt.countDocuments({ quiz: quiz._id, student: req.user._id, passed: true })) === 1) {
    xp = XP.quiz; // only for the first pass
    await addXp(req.user._id, xp);
  }
  res.json({ attemptId: saved._id, score, total: quiz.questions.length, percent, passed: saved.passed, xp });
}

// Result review with correct answers. Works only after the attempt is finished.
export async function attemptResult(req, res) {
  const attempt = await QuizAttempt.findById(req.params.attemptId).populate('student', 'name');
  if (!attempt) throw new HttpError(404, 'Attempt not found.');
  const quiz = await Quiz.findById(attempt.quiz);
  if (!sameId(attempt.student, req.user)) await getManagedCourse(req.user, attempt.course);
  await closeExpired(attempt.quiz, attempt.student._id);
  const fresh = await QuizAttempt.findById(attempt._id);
  if (fresh.status === 'running') throw new HttpError(403, 'Finish the quiz to see the answers.');
  // While the student has attempts left, only right or wrong is shown.
  const used = await QuizAttempt.countDocuments({ quiz: quiz._id, student: attempt.student._id });
  const showAnswers = req.user.role !== 'student' || used >= quiz.attemptLimit || fresh.passed;
  res.json({
    attempt: fresh,
    student: attempt.student,
    quiz: { _id: quiz._id, title: quiz.title, course: quiz.course, passPercent: quiz.passPercent },
    showAnswers,
    questions: quiz.questions.map((question, index) => ({
      text: question.text,
      options: question.options,
      chosen: fresh.answers[index] ?? -1,
      isRight: fresh.answers[index] === question.correct,
      ...(showAnswers ? { correct: question.correct, explanation: question.explanation } : {}),
    })),
  });
}

export async function quizAttempts(req, res) {
  const { quiz } = await findQuiz(req);
  const page = getPage(req, 20);
  const filter = { quiz: quiz._id };
  const [items, total] = await Promise.all([
    QuizAttempt.find(filter).sort('-startedAt').skip(page.skip).limit(page.limit).select('-answers').populate('student', 'name email avatar'),
    QuizAttempt.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page));
}

// All quiz results of the logged-in student
export async function myResults(req, res) {
  const attempts = await QuizAttempt.find({ student: req.user._id, status: { $ne: 'running' } }).sort('-startedAt').limit(100).select('-answers').populate('quiz', 'title').lean();
  const courses = await Course.find({ _id: { $in: attempts.map((a) => a.course) } }).select('title').lean();
  res.json(attempts.map((a) => ({ ...a, course: courses.find((c) => sameId(c, a.course)) })));
}
