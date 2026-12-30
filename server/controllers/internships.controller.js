import { Application, Internship, InternTask, Payment, StoredFile, User, WorkLog } from '../models/index.js';
import { canManageInternship, getApplication } from '../utils/access.js';
import { deleteFile, saveFile } from '../utils/files.js';
import { contains, getPage, pageResult, randomCode } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify } from '../utils/notify.js';
import { offerLetterPdf } from '../utils/pdf.js';
import { issueCertificate } from './certificates.controller.js';
import { freeSeat, takeSeat } from './enrollments.controller.js';

// ---------- Internships ----------

export async function manageList(req, res) {
  const filter = req.user.role === 'trainer' ? { mentor: req.user._id } : {};
  if (req.query.search) filter.title = contains(req.query.search);
  if (req.query.status) filter.status = req.query.status;
  const page = getPage(req, 9);
  const [items, total] = await Promise.all([
    Internship.find(filter).sort('-createdAt _id').skip(page.skip).limit(page.limit).populate('mentor', 'name avatar').lean(),
    Internship.countDocuments(filter),
  ]);
  for (const item of items) item.applicationCount = await Application.countDocuments({ internship: item._id });
  res.json(pageResult(items, total, page));
}

async function prepare(user, data) {
  if (user.role === 'trainer') data.mentor = user._id; // trainers mentor their own internships
  if (!data.mentor || !(await User.exists({ _id: data.mentor, role: 'trainer' }))) throw new HttpError(400, 'Choose a mentor.');
  if (data.payType === 'unpaid') data.amount = 0;
  else if (!data.amount) throw new HttpError(400, 'Enter the amount.');
  return data;
}

export async function createInternship(req, res) {
  res.status(201).json(await Internship.create(await prepare(req.user, req.body)));
}

export async function updateInternship(req, res) {
  const internship = await Internship.findById(req.params.id);
  if (!internship) throw new HttpError(404, 'Internship not found.');
  if (!canManageInternship(req.user, internship)) throw new HttpError(403, 'You can manage only your own internships.');
  const data = await prepare(req.user, req.body);
  const saved = await Internship.findOneAndUpdate({ _id: internship._id, seatsTaken: { $lte: data.seats } }, data, { returnDocument: 'after' });
  if (!saved) throw new HttpError(400, `${internship.seatsTaken} seats are already taken. The number cannot be lower.`);
  res.json(saved);
}

// ---------- Applications ----------

export async function apply(req, res) {
  const internship = await Internship.findById(req.params.id);
  if (!internship || internship.status !== 'open' || internship.lastDate < new Date()) throw new HttpError(400, 'This internship is closed.');
  if (await Application.exists({ internship: internship._id, student: req.user._id })) throw new HttpError(409, 'You already applied for this internship.');

  // Use a new resume, or the one saved in the profile.
  const uploaded = await saveFile(req.file, { owner: req.user._id, purpose: 'resume' });
  const resume = uploaded?._id || req.user.resume;
  if (!resume || !(await StoredFile.exists({ _id: resume }))) throw new HttpError(400, 'Upload your resume (PDF or Word).');

  const application = await Application.create({ internship: internship._id, student: req.user._id, resume, note: req.body.note, history: [{ status: 'Applied' }] });
  await notify(internship.mentor, { type: 'application', title: `New application: ${internship.title}`, text: req.user.name, link: `/app/applications/${application._id}` });
  res.status(201).json(application);
}

export async function listApplications(req, res) {
  const { user } = req;
  const filter = {};
  if (user.role === 'student') filter.student = user._id;
  if (user.role === 'trainer') filter.internship = { $in: await Internship.find({ mentor: user._id }).distinct('_id') };
  if (req.query.internship) filter.$and = [{ internship: req.query.internship }];
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search && user.role !== 'student') filter.student = { $in: await User.find({ name: contains(req.query.search) }).distinct('_id') };
  const page = getPage(req, 12);
  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort('-createdAt _id')
      .skip(page.skip)
      .limit(page.limit)
      .populate('student', 'name email avatar college')
      .populate({ path: 'internship', select: 'title domain mode durationWeeks mentor', populate: { path: 'mentor', select: 'name' } }),
    Application.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page));
}

export async function readApplication(req, res) {
  const { application, manager } = await getApplication(req.user, req.params.id);
  await application.populate([
    { path: 'student', select: 'name email avatar phone college department year usn skills linkedin github' },
    { path: 'internship.mentor', select: 'name avatar' },
    { path: 'resume finalReport', select: 'originalName size mimeType' },
  ]);
  const [tasks, logs] = await Promise.all([InternTask.find({ application: application._id }).sort('dueAt'), WorkLog.find({ application: application._id }).sort('-date -createdAt')]);
  res.json({ application, manager, tasks, logs });
}

// Which status can follow which one
const NEXT_STATUS = {
  Applied: ['Shortlisted', 'Selected', 'Rejected'],
  Shortlisted: ['Selected', 'Rejected'],
  Selected: ['Ongoing', 'Rejected'],
  Ongoing: ['Completed'],
};

export async function setStatus(req, res) {
  const { application, manager } = await getApplication(req.user, req.params.id);
  if (!manager) throw new HttpError(403, 'Only the mentor or the admin can change the status.');
  const { internship } = application;
  const from = application.status;
  const { status, startDate } = req.body;
  if (!(NEXT_STATUS[from] || []).includes(status)) throw new HttpError(400, `The status cannot change from ${from} to ${status}.`);

  if (status === 'Rejected' && from === 'Selected') {
    const payment = await Payment.findOne({ source: application._id });
    if (payment?.paid > 0) throw new HttpError(400, 'This student has already paid, so the application cannot be rejected.');
  }
  if (status === 'Completed') {
    if (!application.finalReport) throw new HttpError(400, 'The student must submit the final report first.');
    if (application.score === undefined || application.score === null) throw new HttpError(400, 'Save the evaluation first.');
  }
  if (status === 'Selected' && !(await takeSeat(Internship, internship._id, 'seats'))) throw new HttpError(409, 'All seats of this internship are taken.');

  const update = { status };
  if (status === 'Selected') Object.assign(update, { offerNumber: `OFFER-${new Date().getFullYear()}-${randomCode(6)}`, startDate: startDate || new Date() });
  const saved = await Application.findOneAndUpdate({ _id: application._id, status: from }, { ...update, $push: { history: { status } } }, { returnDocument: 'after' });
  if (!saved) {
    if (status === 'Selected') await freeSeat(Internship, internship._id);
    throw new HttpError(409, 'The status was changed by someone else. Refresh the page.');
  }

  if (status === 'Selected' && internship.payType === 'fee') {
    await Payment.updateOne({ source: application._id }, { $setOnInsert: { student: application.student, itemType: 'internship', title: internship.title, amount: internship.amount } }, { upsert: true });
  }
  if (status === 'Rejected' && from === 'Selected') {
    await freeSeat(Internship, internship._id);
    await Payment.deleteOne({ source: application._id, paid: 0 });
  }
  if (status === 'Completed') await issueCertificate({ student: application.student, type: 'internship', source: application._id, title: internship.title });

  const messages = {
    Shortlisted: 'You are on the shortlist.',
    Selected: 'Congratulations! Your offer letter is ready.',
    Rejected: 'You were not selected this time. Keep going!',
    Ongoing: 'Your internship has started.',
    Completed: 'Well done! Your internship certificate is ready.',
  };
  await notify(application.student, { type: 'application', title: `${internship.title}: ${status}`, text: messages[status], link: `/app/applications/${application._id}` });
  res.json(saved);
}

export async function offerLetter(req, res) {
  const { application } = await getApplication(req.user, req.params.id);
  if (!application.offerNumber || application.status === 'Rejected') throw new HttpError(400, 'The offer letter is created when the student is selected.');
  await application.populate([{ path: 'student', select: 'name' }, { path: 'internship.mentor', select: 'name' }]);
  offerLetterPdf(res, { application, student: application.student, internship: application.internship, mentor: application.internship.mentor });
}

// ---------- Tasks ----------

async function getRunning(req, id, needManager) {
  const { application, manager } = await getApplication(req.user, id);
  if (needManager && !manager) throw new HttpError(403, 'Only the mentor can do this.');
  if (!needManager && manager) throw new HttpError(403, 'Only the intern can do this.');
  if (!['Selected', 'Ongoing'].includes(application.status)) throw new HttpError(400, 'This works only while the internship is running.');
  return application;
}

export async function addTask(req, res) {
  const application = await getRunning(req, req.params.id, true);
  const task = await InternTask.create({ ...req.body, application: application._id });
  await notify(application.student, { type: 'assignment', title: `New ${task.kind}: ${task.title}`, text: application.internship.title, link: `/app/applications/${application._id}` });
  res.status(201).json(task);
}

async function findTask(req, needManager) {
  const task = await InternTask.findById(req.params.taskId);
  if (!task) throw new HttpError(404, 'Task not found.');
  return { task, application: await getRunning(req, task.application, needManager) };
}

export async function deleteTask(req, res) {
  const { task } = await findTask(req, true);
  if (task.status !== 'assigned') throw new HttpError(400, 'The intern already worked on this task.');
  await task.deleteOne();
  res.json({ message: 'Task deleted.' });
}

export async function submitTask(req, res) {
  const { task, application } = await findTask(req, false);
  if (task.status === 'approved') throw new HttpError(400, 'This task is already approved.');
  if (!req.body.workLink && !req.body.workNote) throw new HttpError(400, 'Add a link or a short note about your work.');
  await task.set({ ...req.body, status: 'submitted' }).save();
  await notify(application.internship.mentor, { type: 'assignment', title: `Task submitted: ${task.title}`, text: req.user.name, link: `/app/applications/${application._id}` });
  res.json(task);
}

export async function reviewTask(req, res) {
  const { task, application } = await findTask(req, true);
  if (task.status !== 'submitted') throw new HttpError(400, 'The intern has not submitted this task yet.');
  await task.set(req.body).save();
  await notify(application.student, { type: 'marks', title: `${task.title}: ${task.status === 'approved' ? 'approved' : 'changes needed'}`, text: task.feedback, link: `/app/applications/${application._id}` });
  res.json(task);
}

// ---------- Work logs, report and evaluation ----------

export async function addLog(req, res) {
  const application = await getRunning(req, req.params.id, false);
  if (req.body.date > new Date()) throw new HttpError(400, 'The date cannot be in the future.');
  res.status(201).json(await WorkLog.create({ ...req.body, application: application._id }));
}

export async function commentLog(req, res) {
  const log = await WorkLog.findById(req.params.logId);
  if (!log) throw new HttpError(404, 'Work log not found.');
  const { application, manager } = await getApplication(req.user, log.application);
  if (!manager) throw new HttpError(403, 'Only the mentor can do this.');
  await log.set({ mentorComment: req.body.mentorComment, reviewed: true }).save();
  await notify(application.student, { type: 'marks', title: 'Your mentor reviewed a work log', text: log.mentorComment.slice(0, 80), link: `/app/applications/${application._id}` });
  res.json(log);
}

export async function submitReport(req, res) {
  const application = await getRunning(req, req.params.id, false);
  if (!req.file && !application.finalReport) throw new HttpError(400, 'Choose your report file.');
  if (req.file) {
    const old = application.finalReport;
    application.finalReport = (await saveFile(req.file, { owner: req.user._id, purpose: 'report', application: application._id }))._id;
    await deleteFile(old);
  }
  application.githubLink = req.body.githubLink || '';
  await application.save();
  await notify(application.internship.mentor, { type: 'application', title: `Final report: ${application.internship.title}`, text: req.user.name, link: `/app/applications/${application._id}` });
  res.json({ message: 'Report submitted.' });
}

export async function evaluate(req, res) {
  const application = await getRunning(req, req.params.id, true);
  await application.set(req.body).save();
  res.json({ message: 'Evaluation saved.' });
}
