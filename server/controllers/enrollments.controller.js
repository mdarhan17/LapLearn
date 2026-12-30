import { Batch, Course, Enrollment, Payment, User } from '../models/index.js';
import { contains, getPage, pageResult } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { allAdmins, notify } from '../utils/notify.js';

// Takes one seat only if a seat is free. MongoDB does the check and the change in
// one step, so two approvals at the same moment cannot overfill a batch.
export const takeSeat = (Model, id, limitField) =>
  Model.findOneAndUpdate({ _id: id, $expr: { $lt: ['$seatsTaken', `$${limitField}`] } }, { $inc: { seatsTaken: 1 } }, { returnDocument: 'after' });

export const freeSeat = (Model, id) => Model.updateOne({ _id: id, seatsTaken: { $gt: 0 } }, { $inc: { seatsTaken: -1 } });

export async function requestEnrollment(req, res) {
  const batch = await Batch.findById(req.body.batch);
  const course = batch && (await Course.findById(batch.course));
  if (!course || course.status !== 'published') throw new HttpError(404, 'This course is not open for enrollment.');
  if (batch.endDate < new Date()) throw new HttpError(400, 'This batch has already ended.');
  if (batch.seatsTaken >= batch.seatLimit) throw new HttpError(409, 'This batch is full. Please choose another batch.');

  const old = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (old && old.status !== 'rejected') throw new HttpError(409, 'You already requested or joined this course.');

  let enrollment = old;
  if (old) {
    Object.assign(old, { batch: batch._id, status: 'pending', reason: '' });
    await old.save();
  } else {
    enrollment = await Enrollment.create({ student: req.user._id, course: course._id, batch: batch._id });
  }
  await notify(await allAdmins(), { type: 'enrollment', title: 'New enrollment request', text: `${req.user.name}: ${course.title}`, link: '/app/enrollments' });
  res.status(201).json(enrollment);
}

// A student can cancel a request that is still waiting.
export async function cancelRequest(req, res) {
  const result = await Enrollment.deleteOne({ _id: req.params.id, student: req.user._id, status: 'pending' });
  if (!result.deletedCount) throw new HttpError(400, 'Only a waiting request can be cancelled.');
  res.json({ message: 'Request cancelled.' });
}

export async function listEnrollments(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.course) filter.course = req.query.course;
  if (req.query.search) {
    const text = contains(req.query.search);
    filter.student = { $in: await User.find({ $or: [{ name: text }, { email: text }] }).distinct('_id') };
  }
  const page = getPage(req, 10);
  const [items, total] = await Promise.all([
    Enrollment.find(filter)
      .sort('-createdAt _id')
      .skip(page.skip)
      .limit(page.limit)
      .populate('student', 'name email avatar college')
      .populate('course', 'title fee')
      .populate('batch', 'name seatLimit seatsTaken'),
    Enrollment.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page));
}

export async function approveEnrollment(req, res) {
  // Only one request can change "pending" to "approved".
  const enrollment = await Enrollment.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, { status: 'approved', approvedAt: new Date() }, { returnDocument: 'after' }).populate('course');
  if (!enrollment) throw new HttpError(400, 'Only a waiting request can be approved.');

  if (!(await takeSeat(Batch, enrollment.batch, 'seatLimit'))) {
    await Enrollment.updateOne({ _id: enrollment._id }, { status: 'pending', $unset: { approvedAt: 1 } });
    throw new HttpError(409, 'This batch is full. Increase the seat limit or reject the request.');
  }
  // A fee record is created, so the admin can add payments later.
  if (enrollment.course.fee > 0) {
    await Payment.updateOne(
      { source: enrollment._id },
      { $setOnInsert: { student: enrollment.student, itemType: 'course', title: enrollment.course.title, amount: enrollment.course.fee } },
      { upsert: true }
    );
  }
  await notify(enrollment.student, { type: 'enrollment', title: 'You are in!', text: `Your request for ${enrollment.course.title} was approved.`, link: `/app/courses/${enrollment.course._id}` });
  res.json(enrollment);
}

// Rejects a waiting request, or removes a student who was approved before.
export async function rejectEnrollment(req, res) {
  const enrollment = await Enrollment.findById(req.params.id).populate('course', 'title');
  if (!enrollment || !['pending', 'approved'].includes(enrollment.status)) throw new HttpError(400, 'This enrollment cannot be rejected.');
  const wasApproved = enrollment.status === 'approved';
  if (wasApproved) {
    const payment = await Payment.findOne({ source: enrollment._id });
    if (payment?.paid > 0) throw new HttpError(400, 'This student has already paid, so the enrollment cannot be removed.');
  }
  const changed = await Enrollment.updateOne({ _id: enrollment._id, status: enrollment.status }, { status: 'rejected', reason: req.body.reason || '' });
  if (!changed.modifiedCount) throw new HttpError(409, 'This enrollment was changed by someone else. Refresh the page.');
  if (wasApproved) {
    await freeSeat(Batch, enrollment.batch);
    await Payment.deleteOne({ source: enrollment._id, paid: 0 });
  }
  await notify(enrollment.student, { type: 'enrollment', title: 'Enrollment not approved', text: req.body.reason || enrollment.course.title, link: '/app/courses' });
  res.json({ message: 'Enrollment rejected.' });
}
