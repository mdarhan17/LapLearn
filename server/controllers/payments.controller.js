// Payments are recorded by hand in this version. No online payment is connected.
import { Payment, User } from '../models/index.js';
import { contains, getPage, money, pageResult, randomCode, sameId } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify } from '../utils/notify.js';
import { receiptPdf } from '../utils/pdf.js';

export async function listPayments(req, res) {
  const filter = {};
  if (req.user.role === 'student') filter.student = req.user._id;
  else if (req.query.search) {
    const text = contains(req.query.search);
    filter.$or = [{ title: text }, { student: { $in: await User.find({ $or: [{ name: text }, { email: text }] }).distinct('_id') } }];
  }
  if (req.query.state === 'due') filter.$expr = { $lt: ['$paid', '$amount'] };
  if (req.query.state === 'paid') filter.$expr = { $gte: ['$paid', '$amount'] };
  const page = getPage(req, 10);
  const [items, total, [sum]] = await Promise.all([
    Payment.find(filter).sort('-updatedAt _id').skip(page.skip).limit(page.limit).populate('student', 'name email avatar'),
    Payment.countDocuments(filter),
    Payment.aggregate([{ $match: filter }, { $group: { _id: null, amount: { $sum: '$amount' }, paid: { $sum: '$paid' } } }]),
  ]);
  res.json({ ...pageResult(items, total, page), sum: { amount: sum?.amount || 0, paid: sum?.paid || 0 } });
}

export async function recordPayment(req, res) {
  const { amount, method, reference, date } = req.body;
  if (date > new Date()) throw new HttpError(400, 'The date cannot be in the future.');
  const entry = { amount, method, reference, date, recordedBy: req.user._id, receiptNo: `RCPT-${new Date().getFullYear()}-${randomCode(7)}` };
  // The balance check and the save happen in one step, so the student can never pay too much.
  const payment = await Payment.findOneAndUpdate(
    { _id: req.params.id, $expr: { $lte: [{ $add: ['$paid', amount] }, '$amount'] } },
    { $inc: { paid: amount }, $push: { entries: entry } },
    { returnDocument: 'after' }
  );
  if (!payment) throw new HttpError(400, 'The amount is more than the balance.');
  await notify(payment.student, { type: 'payment', title: 'Payment received', text: `${money(amount)} for ${payment.title}`, link: '/app/payments' });
  res.status(201).json(payment);
}

export async function receipt(req, res) {
  const payment = await Payment.findOne({ 'entries.receiptNo': req.params.receiptNo }).populate('student', 'name email');
  if (!payment) throw new HttpError(404, 'Receipt not found.');
  if (req.user.role !== 'admin' && !sameId(payment.student, req.user)) throw new HttpError(403, 'This receipt belongs to someone else.');
  receiptPdf(res, { payment, entry: payment.entries.find((item) => item.receiptNo === req.params.receiptNo), student: payment.student });
}
