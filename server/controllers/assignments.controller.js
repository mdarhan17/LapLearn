import { Assignment, Course, Enrollment, Submission } from '../models/index.js';
import { ACTIVE_ENROLLMENT, getManagedCourse, getOpenCourse } from '../utils/access.js';
import { deleteFile, saveFile } from '../utils/files.js';
import { niceDateTime } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify, studentsOfCourse } from '../utils/notify.js';
import { addXp, XP } from '../utils/points.js';

const FILE_FIELDS = 'originalName size mimeType';

export async function listAssignments(req, res) {
  const { user } = req;
  const filter = {};
  if (req.query.course) {
    await getOpenCourse(user, req.query.course);
    filter.course = req.query.course;
  } else if (user.role === 'student') {
    filter.course = { $in: await Enrollment.find({ student: user._id, status: { $in: ACTIVE_ENROLLMENT } }).distinct('course') };
  } else if (user.role === 'trainer') {
    filter.course = { $in: await Course.find({ trainer: user._id }).distinct('_id') };
  }
  const assignments = await Assignment.find(filter).sort('dueAt').populate('course', 'title').populate('file', FILE_FIELDS).lean();

  if (user.role === 'student') {
    const mine = await Submission.find({ student: user._id, assignment: { $in: assignments.map((a) => a._id) } }).populate('file', FILE_FIELDS).lean();
    assignments.forEach((a) => (a.mySubmission = mine.find((s) => String(s.assignment) === String(a._id)) || null));
  } else {
    for (const a of assignments) {
      a.submissionCount = await Submission.countDocuments({ assignment: a._id });
      a.toReview = await Submission.countDocuments({ assignment: a._id, status: 'submitted' });
    }
  }
  res.json(assignments);
}

const checkMarks = ({ passMarks, maxMarks }) => {
  if (passMarks > maxMarks) throw new HttpError(400, 'Pass marks cannot be more than maximum marks.');
};

export async function createAssignment(req, res) {
  const course = await getManagedCourse(req.user, req.body.course);
  checkMarks(req.body);
  if (req.body.dueAt < new Date()) throw new HttpError(400, 'The deadline must be in the future.');
  const file = await saveFile(req.file, { owner: req.user._id, purpose: 'assignment', course: course._id });
  const assignment = await Assignment.create({ ...req.body, file: file?._id });
  await notify(await studentsOfCourse(course._id), {
    type: 'assignment',
    title: `New assignment: ${assignment.title}`,
    text: `Submit before ${niceDateTime(assignment.dueAt)}`,
    link: `/app/courses/${course._id}/assignments`,
  });
  res.status(201).json(assignment);
}

async function findAssignment(req) {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new HttpError(404, 'Assignment not found.');
  await getManagedCourse(req.user, assignment.course);
  return assignment;
}

export async function updateAssignment(req, res) {
  const assignment = await findAssignment(req);
  checkMarks(req.body);
  if (req.body.dueAt.getTime() !== assignment.dueAt.getTime()) assignment.reminderSent = false;
  if (req.file) {
    await deleteFile(assignment.file);
    assignment.file = (await saveFile(req.file, { owner: req.user._id, purpose: 'assignment', course: assignment.course }))._id;
  }
  Object.assign(assignment, { ...req.body, course: assignment.course });
  await assignment.save();
  res.json(assignment);
}

export async function deleteAssignment(req, res) {
  const assignment = await findAssignment(req);
  if (await Submission.exists({ assignment: assignment._id })) throw new HttpError(400, 'Students already submitted work, so this cannot be deleted.');
  await deleteFile(assignment.file);
  await assignment.deleteOne();
  res.json({ message: 'Assignment deleted.' });
}

// First submission is allowed after the deadline, with a late label.
// Resubmission is allowed before the deadline, or when the trainer returned the work.
export async function submitWork(req, res) {
  const assignment = await Assignment.findById(req.params.id).populate('course', 'title trainer');
  if (!assignment) throw new HttpError(404, 'Assignment not found.');
  const { enrollment } = await getOpenCourse(req.user, assignment.course._id);
  if (!enrollment) throw new HttpError(403, 'Only students can submit work.');
  const { text = '', link = '' } = req.body;
  if (!text && !link && !req.file) throw new HttpError(400, 'Add a file, a text or a link.');

  const now = new Date();
  const isLate = now > assignment.dueAt;
  const old = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
  if (old && isLate && old.status !== 'returned') throw new HttpError(400, 'The deadline is over, so you cannot submit again.');

  const file = await saveFile(req.file, { owner: req.user._id, purpose: 'submission', course: assignment.course._id });
  const data = { text, link, file: file?._id, submittedAt: now, isLate, status: 'submitted', marks: undefined, passed: undefined, feedback: '' };
  let submission;
  if (old) {
    const oldFile = old.file;
    submission = await old.set(data).save();
    await deleteFile(oldFile);
  } else {
    submission = await Submission.create({ ...data, assignment: assignment._id, course: assignment.course._id, student: req.user._id });
  }
  await notify(assignment.course.trainer, { type: 'assignment', title: `Work submitted: ${assignment.title}`, text: req.user.name, link: `/app/courses/${assignment.course._id}/assignments` });
  res.status(201).json(submission);
}

export async function listSubmissions(req, res) {
  const assignment = await findAssignment(req);
  const [submissions, students] = await Promise.all([
    Submission.find({ assignment: assignment._id }).sort('submittedAt').populate('student', 'name email avatar').populate('file', FILE_FIELDS),
    Enrollment.countDocuments({ course: assignment.course, status: { $in: ACTIVE_ENROLLMENT } }),
  ]);
  res.json({ assignment, submissions, studentCount: students });
}

export async function gradeSubmission(req, res) {
  const submission = await Submission.findById(req.params.submissionId).populate('assignment');
  if (!submission) throw new HttpError(404, 'Submission not found.');
  await getManagedCourse(req.user, submission.course);
  const { action, marks, feedback = '' } = req.body;
  const { assignment } = submission;

  if (action === 'return') {
    submission.set({ status: 'returned', feedback, marks: undefined, passed: undefined });
  } else {
    if (marks === undefined) throw new HttpError(400, 'Enter the marks.');
    if (marks > assignment.maxMarks) throw new HttpError(400, `Marks cannot be more than ${assignment.maxMarks}.`);
    submission.set({ status: 'graded', marks, feedback, passed: marks >= assignment.passMarks });
    if (submission.passed && !submission.xpGiven) {
      submission.xpGiven = true;
      await addXp(submission.student, XP.assignment);
    }
  }
  await submission.save();
  await notify(submission.student, {
    type: 'marks',
    title: action === 'return' ? `Please improve: ${assignment.title}` : `Marks published: ${assignment.title}`,
    text: action === 'return' ? feedback || 'Your trainer returned your work.' : `You got ${marks} out of ${assignment.maxMarks}.`,
    link: `/app/courses/${submission.course}/assignments`,
  });
  res.json(submission);
}
