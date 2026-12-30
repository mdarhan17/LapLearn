// Extra feature: XP points, daily streak and badges.
import { User, LessonProgress, Submission, QuizAttempt, Certificate, Doubt, Application } from '../models/index.js';
import { dayText } from './helpers.js';

export const XP = { lesson: 10, assignment: 25, quiz: 30, certificate: 100 };

// Adds points and updates the streak of days in a row.
export async function addXp(userId, points) {
  const user = await User.findById(userId);
  if (!user) return;
  const today = dayText();
  const yesterday = dayText(new Date(Date.now() - 24 * 60 * 60 * 1000));
  let streak = user.streak;
  if (user.lastActiveDay !== today) streak = user.lastActiveDay === yesterday ? user.streak + 1 : 1;
  await User.updateOne({ _id: userId }, { $inc: { xp: points }, $set: { streak, lastActiveDay: today } });
}

// The saved streak is only correct if the student was active today or yesterday.
export function currentStreak(user) {
  const yesterday = dayText(new Date(Date.now() - 24 * 60 * 60 * 1000));
  return user.lastActiveDay >= yesterday ? user.streak : 0;
}

// Badges are calculated from real work, so they never need to be stored.
export async function getBadges(user) {
  const student = user._id;
  const [lessons, passedWork, passedQuizzes, perfect, certificates, answers, internships] = await Promise.all([
    LessonProgress.countDocuments({ student, completed: true }),
    Submission.countDocuments({ student, passed: true }),
    QuizAttempt.find({ student, passed: true }).distinct('quiz'),
    QuizAttempt.exists({ student, percent: 100 }),
    Certificate.countDocuments({ student, revoked: false }),
    Doubt.countDocuments({ 'answers.author': student }),
    Application.countDocuments({ student, status: { $in: ['Selected', 'Ongoing', 'Completed'] } }),
  ]);
  return [
    { id: 'start', name: 'Off the blocks', about: 'Complete your first lesson', doodle: 'lappy', earned: lessons >= 1 },
    { id: 'ten', name: 'Warm legs', about: 'Complete 10 lessons', doodle: 'book', earned: lessons >= 10 },
    { id: 'streak', name: 'On a roll', about: 'Learn 3 days in a row', doodle: 'clock', earned: currentStreak(user) >= 3 },
    { id: 'work', name: 'Homework hero', about: 'Pass 3 assignments', doodle: 'pencil', earned: passedWork >= 3 },
    { id: 'quiz', name: 'Quick thinker', about: 'Pass 2 quizzes', doodle: 'bulb', earned: passedQuizzes.length >= 2 },
    { id: 'perfect', name: 'Full marks', about: 'Score 100% in a quiz', doodle: 'rocket', earned: Boolean(perfect) },
    { id: 'helper', name: 'Good teammate', about: 'Answer a doubt', doodle: 'chat', earned: answers >= 1 },
    { id: 'intern', name: 'Real world', about: 'Get selected for an internship', doodle: 'bag', earned: internships >= 1 },
    { id: 'finish', name: 'Finish line', about: 'Earn a certificate', doodle: 'trophy', earned: certificates >= 1 },
  ];
}
