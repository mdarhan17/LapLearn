// Demo data. Run inside the server folder:
//   npm run seed              adds demo data, never deletes anything
//   npm run seed -- --reset   DELETES all LapLearn data first, then adds demo data
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import { connectDatabase } from '../config/db.js';
import { checkEnv } from '../config/env.js';
import * as models from '../models/index.js';
import { privateDir } from '../utils/files.js';
import { dayText, randomCode } from '../utils/helpers.js';
import { courseContent, internshipContent } from './content.js';

const { User, StoredFile, Course, Lap, Lesson, Batch, Enrollment, LessonProgress, LiveSession, Attendance, Assignment, Submission, Quiz, QuizAttempt, Internship, Application, InternTask, WorkLog, Conversation, Message, Doubt, Announcement, Certificate, Payment, Notification, Review, ContactMessage, Setting } = models;

const PASSWORDS = { admin: 'Admin@123', trainer: 'Trainer@123', student: 'Student@123' };
const DAY = 24 * 60 * 60 * 1000;
const days = (n) => new Date(Date.now() + n * DAY); // days(-3) = three days ago
const at = (n, hour) => {
  // A day from now at a fixed hour, for nice class times
  const date = days(n);
  date.setHours(hour, 0, 0, 0);
  return date;
};

// Writes a small real PDF, so downloads work in the demo.
function createPdfFile(title, lines) {
  const storedName = `${crypto.randomUUID()}.pdf`;
  const target = path.join(privateDir, storedName);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 56 });
    const stream = fs.createWriteStream(target);
    doc.pipe(stream);
    doc.fontSize(22).fillColor('#4f35e0').text(title).moveDown();
    lines.forEach((line) => doc.fontSize(12).fillColor('#1b1147').text(line, { lineGap: 4 }).moveDown(0.6));
    doc.end();
    stream.on('finish', () => resolve({ storedName, size: fs.statSync(target).size, mimeType: 'application/pdf' }));
    stream.on('error', reject);
  });
}

const addFile = async (details, title, lines) =>
  StoredFile.create({ ...details, originalName: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`, ...(await createPdfFile(title, lines)) });

async function resetDatabase() {
  const files = await StoredFile.find().select('storedName');
  files.forEach((file) => fs.rmSync(path.join(privateDir, path.basename(file.storedName)), { force: true }));
  for (const model of Object.values(models)) await model.deleteMany({});
}

async function createUsers() {
  const hash = Object.fromEntries(await Promise.all(Object.entries(PASSWORDS).map(async ([role, text]) => [role, await bcrypt.hash(text, 10)])));
  const isFirst = (await User.estimatedDocumentCount()) === 0;
  const admin = await User.create({ name: 'Meera Nair', email: 'admin@laplearn.demo', password: hash.admin, role: 'admin', ...(isFirst ? { isOwner: true } : {}), createdAt: days(-190) });

  const trainers = await User.create(
    [
      ['Arjun Shetty', 'arjun@laplearn.demo', 'React, Node.js and product design', 'Eight years of building web products. Arjun teaches by building small things every day.'],
      ['Fathima Rahman', 'fathima@laplearn.demo', 'Python, data science and machine learning', 'Former data analyst who loves turning messy tables into clear answers.'],
      ['Kiran Pai', 'kiran@laplearn.demo', 'Cloud, networks and security', 'Keeps servers calm and students curious. Kiran believes every error message is a clue.'],
    ].map(([name, email, expertise, bio], i) => ({ name, email, expertise, bio, password: hash.trainer, role: 'trainer', phone: `+91 90000 0010${i}`, createdAt: days(-180) }))
  );

  const names = ['Asha Kumari', 'Rahul Bhat', 'Sneha Rao', 'Mohammed Faiz', 'Divya Prabhu', 'Nikhil Menon', 'Aisha Khan', 'Vivek Hegde', 'Pooja Kamath', 'Joel Dsouza', 'Ananya Shenoy', 'Rohan Das', 'Lakshmi Iyer', 'Imran Ali', 'Tanvi Gowda'];
  const colleges = ['Coastal Institute of Technology', 'Hillside Engineering College', 'City Degree College'];
  const departments = ['Computer Science', 'Information Science', 'BCA'];
  const students = await User.create(
    names.map((name, i) => ({
      name,
      email: `${name.split(' ')[0].toLowerCase()}@laplearn.demo`,
      password: hash.student,
      role: 'student',
      phone: `+91 90000 002${String(i).padStart(2, '0')}`,
      college: colleges[i % 3],
      department: departments[i % 3],
      year: `${(i % 4) + 1}`,
      usn: `LL24CS${String(i + 1).padStart(3, '0')}`,
      skills: [['HTML', 'CSS', 'JavaScript'], ['Python', 'SQL'], ['Java', 'Git']][i % 3],
      createdAt: days(-165 + i * 11),
    }))
  );
  return { admin, trainers, students };
}

async function createCourses(trainers) {
  const courses = [];
  for (const [index, data] of courseContent.entries()) {
    const { laps, quizzes, assignments, trainer, ...fields } = data;
    const course = await Course.create({ ...fields, trainer: trainers[trainer]._id, status: 'published', createdAt: days(-170 + index * 5) });
    const lessons = [];
    for (const [lapIndex, [lapTitle, ...lapLessons]] of laps.entries()) {
      const lap = await Lap.create({ course: course._id, title: lapTitle, order: lapIndex + 1 });
      for (const [lessonIndex, [title, minutes, content]] of lapLessons.entries()) {
        const lesson = new Lesson({ course: course._id, lap: lap._id, title, minutes, content, order: lessonIndex + 1 });
        if (lessonIndex === 0) {
          const file = await addFile({ owner: trainers[trainer]._id, purpose: 'material', course: course._id }, `${lapTitle} notes`, content.split('\n\n'));
          lesson.materials.push({ title: `${lapTitle} notes`, kind: 'file', file: file._id });
        }
        lessons.push(await lesson.save());
      }
    }
    const quizDocs = await Quiz.create(
      quizzes.map((quiz) => ({
        course: course._id, title: quiz.title, timeLimitMin: quiz.timeLimitMin, attemptLimit: 3, passPercent: 50, published: true,
        questions: quiz.questions.map(([text, options, correct, explanation]) => ({ text, options, correct, explanation })),
      }))
    );
    const dueDays = [-20, 4, 12];
    const assignmentDocs = await Assignment.create(
      assignments.map(([title, instructions, maxMarks, passMarks], i) => ({ course: course._id, title, instructions, maxMarks, passMarks, dueAt: at(index === 0 ? dueDays[i] : index === 4 ? -10 : 5 + index, 20) }))
    );
    const batches = await Batch.create([
      { course: course._id, name: 'Morning batch', startDate: days(-60), endDate: days(60), timing: 'Mon to Fri, 7:30 to 8:30 AM', seatLimit: 20 },
      { course: course._id, name: 'Weekend batch', startDate: days(14), endDate: days(110), timing: 'Sat and Sun, 10 AM to 12 PM', seatLimit: index === 1 ? 2 : 15 },
    ]);
    courses.push({ course, lessons, quizzes: quizDocs, assignments: assignmentDocs, batches, trainer: trainers[trainer] });
  }
  return courses;
}

// [student number, course number, share of lessons completed, months ago]
const JOINED = [
  [0, 0, 0.45, 5], [1, 0, 0.7, 5], [2, 0, 0.3, 4], [3, 0, 0.55, 4], [4, 0, 0.1, 3], [5, 0, 0.85, 3], [6, 0, 0.2, 2],
  [0, 4, 1, 5], [7, 4, 1, 4], [8, 4, 1, 4], [9, 4, 0.4, 2], [2, 4, 0.6, 1],
  [7, 1, 0.75, 3], [8, 1, 0.5, 3], [9, 1, 0.25, 2], [0, 1, 0.12, 1], [10, 1, 0.6, 1],
  [10, 2, 0.5, 2], [11, 2, 0.3, 1], [12, 3, 0.6, 2], [13, 3, 0.3, 1], [14, 5, 0.5, 1], [6, 5, 0.75, 1],
];

const xpOf = new Map();
const addPoints = (student, points) => xpOf.set(String(student._id), (xpOf.get(String(student._id)) || 0) + points);

async function createEnrollments({ admin, students }, courses) {
  for (const [s, c, share, monthsAgo] of JOINED) {
    const student = students[s];
    const { course, lessons, batches, assignments, quizzes } = courses[c];
    const joined = days(-monthsAgo * 28 - s);
    const finished = share === 1;
    const enrollment = await Enrollment.create({ student: student._id, course: course._id, batch: batches[0]._id, status: finished ? 'completed' : 'approved', approvedAt: joined, completedAt: finished ? days(-8) : undefined, createdAt: joined });
    await Batch.updateOne({ _id: batches[0]._id }, { $inc: { seatsTaken: 1 } });

    // Lessons are completed in order
    const doneCount = Math.round(lessons.length * share);
    await LessonProgress.insertMany(lessons.slice(0, doneCount).map((lesson, i) => ({ student: student._id, course: course._id, lesson: lesson._id, completed: true, completedAt: days(-doneCount + i - c), xpGiven: true })));
    addPoints(student, doneCount * 10);

    // Work for assignments that are already due
    const due = assignments.filter((a) => a.dueAt < new Date());
    for (const [i, assignment] of due.entries()) {
      const waiting = !finished && s % 3 === 2; // some work waits for the trainer
      const marks = Math.round(assignment.maxMarks * (0.62 + ((s * 7 + i * 5) % 34) / 100));
      await Submission.create({
        assignment: assignment._id, course: course._id, student: student._id,
        text: 'I finished the task. The most difficult part was making it work on small screens.', link: 'https://github.com/laplearn-demo/practice',
        submittedAt: new Date(assignment.dueAt.getTime() - (s === 4 ? -DAY : DAY)), isLate: s === 4,
        ...(waiting ? {} : { status: 'graded', marks, passed: true, feedback: 'Clear structure and good naming. Next time, add a short README.', xpGiven: true }),
      });
      if (!waiting) addPoints(student, 25);
    }

    // One quiz attempt for students who are a little ahead
    if (share >= 0.4) {
      const quiz = quizzes[0];
      const answers = quiz.questions.map((q, i) => ((s + i) % 4 === 3 ? (q.correct + 1) % q.options.length : q.correct));
      const score = answers.filter((a, i) => a === quiz.questions[i].correct).length;
      const percent = Math.round((score / answers.length) * 100);
      const startedAt = days(-12 + (s % 6));
      await QuizAttempt.create({ quiz: quiz._id, course: course._id, student: student._id, attemptNo: 1, startedAt, expiresAt: new Date(startedAt.getTime() + quiz.timeLimitMin * 60000), submittedAt: new Date(startedAt.getTime() + 180000), answers, score, percent, passed: percent >= 50, status: 'submitted' });
      if (percent >= 50) addPoints(student, 30);
    }

    if (course.fee > 0) {
      const first = Math.round(course.fee / 2);
      const entries = s % 5 === 4 ? [] : [{ amount: first, method: 'UPI', reference: `UPI${100000 + s * 37 + c}`, date: joined }];
      if (s % 2 === 0 && entries.length) entries.push({ amount: course.fee - first, method: 'Cash', date: days(-monthsAgo * 28 + 20) });
      entries.forEach((entry) => Object.assign(entry, { recordedBy: admin._id, receiptNo: `RCPT-${entry.date.getFullYear()}-${randomCode(7)}` }));
      await Payment.create({ student: student._id, itemType: 'course', source: enrollment._id, title: course.title, amount: course.fee, paid: entries.reduce((sum, e) => sum + e.amount, 0), entries, createdAt: joined });
    }

    if (finished) {
      await Certificate.create({ certificateId: s === 0 ? await firstFree('LAP-2026-DEMO2345') : `LAP-2026-${randomCode(8)}`, student: student._id, type: 'course', source: course._id, title: course.title, studentName: student.name, issuedAt: days(-8) });
      addPoints(student, 100);
      const comments = { 0: 'Short lessons and very clear examples. I use the backup rule at home now.', 7: 'The best free course I have taken. The phishing lesson saved my cousin.', 8: 'Good pace for beginners.' };
      await Review.create({ student: student._id, course: course._id, trainer: course.trainer, courseRating: s === 8 ? 4 : 5, trainerRating: 5, comment: comments[s], createdAt: days(-7) });
    }
  }
  await Course.updateOne({ _id: courses[4].course._id }, { ratingAverage: 4.7, ratingCount: 3 });

  // Requests that wait for the admin
  for (const [s, c] of [[11, 0], [12, 0], [13, 1], [3, 2]]) {
    await Enrollment.create({ student: students[s]._id, course: courses[c].course._id, batch: courses[c].batches[1]._id, status: 'pending', createdAt: days(-1) });
  }
}

// The verify page example uses a fixed id. If it exists already, use a random one.
async function firstFree(id) {
  return (await Certificate.exists({ certificateId: id })) ? `LAP-2026-${randomCode(8)}` : id;
}

async function createSessions(courses) {
  for (const [c, { course, batches }] of courses.entries()) {
    const batch = batches[0];
    const members = await Enrollment.find({ batch: batch._id, status: { $in: ['approved', 'completed'] } });
    const past = ['Kick-off and plan', 'Practice hour', 'Questions and answers', 'Build together'];
    for (const [i, title] of past.entries()) {
      const session = await LiveSession.create({ course: course._id, batch: batch._id, title, startAt: at(-20 + i * 5, 19), durationMin: 60, link: 'https://meet.google.com/demo-link-only', reminderSent: true, recordingUrl: i === 0 ? 'https://example.com/recording' : '' });
      await Attendance.insertMany(members.map((m, n) => ({ session: session._id, course: course._id, student: m.student, status: m.status === 'completed' ? 'present' : ['present', 'present', 'late', 'present', 'absent'][(n + i + c) % 5] })));
    }
    // One session starts in 5 minutes in the first course, so the Join button can be tried at once.
    if (c === 0) await LiveSession.create({ course: course._id, batch: batch._id, title: 'Live: React questions hour', startAt: new Date(Date.now() + 5 * 60000), durationMin: 90, link: 'https://meet.google.com/demo-link-only' });
    await LiveSession.create({ course: course._id, batch: batch._id, title: 'Weekly live class', startAt: at(1 + c, 18), durationMin: 60, link: 'https://meet.google.com/demo-link-only' });
    await LiveSession.create({ course: course._id, batch: batch._id, title: 'Project review', startAt: at(5 + c, 18), durationMin: 45, link: 'https://zoom.us/j/0000000000' });
  }
}

async function createInternships({ trainers, students }) {
  const internships = await Internship.create(internshipContent.map((item, i) => ({ ...item, mentor: trainers[item.mentor]._id, lastDate: days(20 + i * 7), createdAt: days(-70 + i * 3) })));

  // [student, internship, statuses in order]
  const list = [
    [0, 0, ['Applied', 'Shortlisted', 'Selected', 'Ongoing']], [1, 0, ['Applied', 'Shortlisted']], [5, 0, ['Applied']], [2, 0, ['Applied', 'Rejected']],
    [7, 1, ['Applied', 'Selected', 'Ongoing', 'Completed']], [8, 1, ['Applied', 'Shortlisted', 'Selected']], [10, 1, ['Applied']],
    [12, 2, ['Applied', 'Selected', 'Ongoing']], [13, 2, ['Applied']], [14, 3, ['Applied', 'Selected']],
  ];
  for (const [s, n, statuses] of list) {
    const student = students[s];
    const internship = internships[n];
    const status = statuses.at(-1);
    const resume = await addFile({ owner: student._id, purpose: 'resume' }, `Resume ${student.name}`, [student.college, `Skills: ${student.skills.join(', ')}`, 'Demo resume created by the seed command.']);
    await User.updateOne({ _id: student._id }, { resume: resume._id });
    const chosen = statuses.includes('Selected');
    const start = days(-49);
    const application = await Application.create({
      internship: internship._id, student: student._id, resume: resume._id, status,
      note: 'I have built two small projects in this area and want to learn how a real team works.',
      history: statuses.map((name, i) => ({ status: name, at: days(-60 + i * 5) })),
      ...(chosen ? { offerNumber: `OFFER-2026-${randomCode(6)}`, startDate: start } : {}),
      createdAt: days(-60),
    });
    if (chosen) await Internship.updateOne({ _id: internship._id }, { $inc: { seatsTaken: 1 } });
    if (chosen && internship.payType === 'fee') await Payment.create({ student: student._id, itemType: 'internship', source: application._id, title: internship.title, amount: internship.amount, paid: 0, entries: [] });

    if (['Ongoing', 'Completed'].includes(status)) {
      const done = status === 'Completed';
      await InternTask.create([
        { application: application._id, title: 'Set up the project', description: 'Run the project on your laptop and write down each step.', dueAt: days(-35), status: 'approved', workLink: 'https://github.com/laplearn-demo/practice', feedback: 'Good notes.' },
        { application: application._id, title: 'Build the filter panel', description: 'Users need to filter the list by date and status.', dueAt: days(-7), status: done ? 'approved' : 'submitted', workLink: 'https://github.com/laplearn-demo/practice', workNote: 'Works on phone and laptop.' },
        { application: application._id, kind: 'project', title: 'Weekly report page', description: 'One page with the three most important numbers of the week.', dueAt: days(done ? -3 : 9), status: done ? 'approved' : 'assigned' },
      ]);
      await WorkLog.create([
        { application: application._id, period: 'daily', date: days(-9), hours: 5, text: 'Read the code of the list page and fixed two small layout problems.', mentorComment: 'Nice start. Add a screenshot next time.', reviewed: true },
        { application: application._id, period: 'daily', date: days(-8), hours: 6, text: 'Created the filter panel and connected it to the API.' },
        { application: application._id, period: 'weekly', date: days(-2), hours: 28, text: 'Finished the filters, wrote a short guide and joined two review meetings.' },
      ]);
      if (done) {
        const report = await addFile({ owner: student._id, purpose: 'report', application: application._id }, 'Final internship report', ['What I built', 'What I learned', 'What I would do next']);
        await Application.updateOne({ _id: application._id }, { finalReport: report._id, githubLink: 'https://github.com/laplearn-demo/practice', score: 88, evaluation: 'Careful with data and clear in meetings. Ready for a junior role.' });
        await Certificate.create({ certificateId: `LAP-2026-${randomCode(8)}`, student: student._id, type: 'internship', source: application._id, title: internship.title, studentName: student.name, issuedAt: days(-2) });
        addPoints(student, 100);
      }
    }
  }
}

async function createChats({ trainers, students }) {
  const talks = [
    [0, 0, ['Hello sir, my state does not update when I push into the array.', 'Hi Asha! push changes the same array, so React does not see a change. Create a new array with the spread operator.', 'It works now. Thank you!', 'Great. Try the same idea with the delete button.'], 1],
    [1, 0, ['Sir, can I use Tailwind in the task list assignment?', 'Yes, Rahul. Any CSS method is fine.'], 0],
    [7, 1, ['Madam, should I drop rows with an empty city?', 'First check how many there are. If it is under 2%, dropping is fine.', 'Only 11 rows. I will drop them.'], 1],
    [12, 2, ['Hello sir, is the private network lab open today?', 'Yes, until 6 PM.'], 0],
  ];
  for (const [s, t, lines, unread] of talks) {
    const chat = await Conversation.create({ student: students[s]._id, trainer: trainers[t]._id });
    for (const [i, text] of lines.entries()) {
      const createdAt = new Date(Date.now() - (lines.length - i) * 7 * 60000);
      const isLast = i === lines.length - 1;
      await Message.create({ conversation: chat._id, sender: i % 2 ? trainers[t]._id : students[s]._id, text, createdAt, seenAt: isLast && unread ? undefined : createdAt });
      if (isLast) await Conversation.updateOne({ _id: chat._id }, { lastText: text, lastAt: createdAt });
    }
  }
}

async function createCommunity({ admin, trainers, students }, courses) {
  await Doubt.create([
    { course: courses[0].course._id, author: students[2]._id, title: 'Why does my useEffect run twice?', text: 'I only want to load the data once, but I see two requests in development.', solved: true, answers: [{ author: trainers[0]._id, text: 'Strict Mode runs effects twice in development to find problems. In the final build it runs once.' }, { author: students[0]._id, text: 'I had the same question. The React docs explain it well.' }] },
    { course: courses[0].course._id, author: students[3]._id, title: 'Grid or Flexbox for a gallery?', text: 'My photos have different heights.' },
    { course: courses[1].course._id, author: students[8]._id, title: 'fillna with mean or median?', text: 'The salary column has a few very large values.', answers: [{ author: trainers[1]._id, text: 'Use the median here. Very large values pull the mean up.' }] },
  ]);
  await Announcement.create([
    { scope: 'all', author: admin._id, title: 'Welcome to the new term', text: 'All courses and internships are open. Finish your profile and upload your resume, so mentors can find you.', createdAt: days(-6) },
    { scope: 'course', course: courses[0].course._id, author: trainers[0]._id, title: 'React task list: hints added', text: 'I added three hints to the notes of the State lesson. Read them before you start.', createdAt: days(-2) },
    { scope: 'batch', course: courses[1].course._id, batch: courses[1].batches[0]._id, author: trainers[1]._id, title: 'Bring your own data', text: 'For the next practice hour, bring any CSV file from your college or hobby.', createdAt: days(-1) },
  ]);
  await ContactMessage.create({ name: 'Suresh Kumar', email: 'suresh@example.com', subject: 'Group admission', message: 'We have 12 students who want to join the Python course together. Is a group batch possible?' });
  const note = (user, type, title, text, link) => ({ user, type, title, text, link });
  await Notification.create([
    note(students[0]._id, 'marks', 'Marks published: Responsive profile page', 'Open the course to read the feedback.', `/app/courses/${courses[0].course._id}/assignments`),
    note(students[0]._id, 'certificate', 'Your certificate is ready', courses[4].course.title, '/app/certificates'),
    note(admin._id, 'enrollment', 'New enrollment requests', '4 requests are waiting.', '/app/enrollments'),
    note(trainers[0]._id, 'assignment', 'Work submitted', 'New work is waiting for review.', `/app/courses/${courses[0].course._id}/assignments`),
  ]);
}

async function seedAll() {
  const people = await createUsers();
  const courses = await createCourses(people.trainers);
  await createEnrollments(people, courses);
  await createSessions(courses);
  await createInternships(people);
  await createChats(people);
  await createCommunity(people, courses);
  for (const [i, student] of people.students.entries()) {
    await User.updateOne({ _id: student._id }, { xp: xpOf.get(String(student._id)) || 0, streak: [4, 2, 1, 6, 3][i % 5], lastActiveDay: dayText(days(i % 3 === 2 ? -3 : -1)) });
  }
  const settings = await Setting.load();
  if (!settings.address) await Setting.updateOne({ key: 'main' }, { supportEmail: 'hello@laplearn.example', supportPhone: '+91 90000 00000', address: 'Mangaluru, Karnataka' });
}

async function run() {
  checkEnv();
  const name = await connectDatabase();
  await Promise.all(Object.values(models).map((model) => model.init())); // create the indexes first
  const reset = process.argv.includes('--reset');
  if (reset) {
    console.log(`--reset: deleting all LapLearn data in the database "${name}"...`);
    await resetDatabase();
  } else if (await User.exists({ email: 'admin@laplearn.demo' })) {
    console.log('The demo data is already there. Nothing was changed.');
    console.log('To delete ALL data and start again: npm run seed -- --reset');
    return mongoose.disconnect();
  }
  console.log('Adding demo data. This takes a few seconds...');
  await seedAll();
  console.log(`
Demo data is ready. Login details:

  Admin    admin@laplearn.demo     ${PASSWORDS.admin}
  Trainer  arjun@laplearn.demo     ${PASSWORDS.trainer}    (also fathima@, kiran@)
  Student  asha@laplearn.demo      ${PASSWORDS.student}    (also rahul@, sneha@, ... 15 students)

  Certificate to try on the verify page: LAP-2026-DEMO2345
`);
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error('\nThe demo data was not added.\n' + error.message + '\n');
  await mongoose.disconnect();
  process.exit(1);
});
