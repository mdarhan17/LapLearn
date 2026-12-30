import { Certificate, Course, Enrollment, User } from '../models/index.js';
import { findEnrollment, getManagedCourse } from '../utils/access.js';
import { contains, getPage, pageResult, randomCode, sameId } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { notify } from '../utils/notify.js';
import { certificatePdf } from '../utils/pdf.js';
import { addXp, XP } from '../utils/points.js';
import { checkCertificateRules } from '../utils/progress.js';

// Creates a certificate once. A second call returns the same certificate.
export async function issueCertificate({ student, type, source, title }) {
  const old = await Certificate.findOne({ student, source });
  if (old) return old;
  const { name } = await User.findById(student);
  const certificate = await Certificate.create({
    certificateId: `LAP-${new Date().getFullYear()}-${randomCode(8)}`,
    student,
    type,
    source,
    title,
    studentName: name,
  });
  await addXp(student, XP.certificate);
  await notify(student, { type: 'certificate', title: 'Your certificate is ready', text: title, link: '/app/certificates' });
  return certificate;
}

async function issueForCourse(studentId, course) {
  const enrollment = await findEnrollment(studentId, course._id);
  if (!enrollment) throw new HttpError(400, 'This student is not in the course.');
  const { eligible, rules } = await checkCertificateRules(studentId, course);
  if (!eligible) {
    const missing = rules.filter((rule) => !rule.ok).map((rule) => `${rule.label} (${rule.detail})`);
    throw new HttpError(400, `Not ready yet. Missing: ${missing.join(', ')}.`);
  }
  await Enrollment.updateOne({ _id: enrollment._id, status: 'approved' }, { status: 'completed', completedAt: new Date() });
  return issueCertificate({ student: studentId, type: 'course', source: course._id, title: course.title });
}

// The student asks for the certificate. The rules are checked on the server.
export async function claim(req, res) {
  const course = await Course.findById(req.params.courseId);
  if (!course) throw new HttpError(404, 'Course not found.');
  res.status(201).json(await issueForCourse(req.user._id, course));
}

// The trainer or the admin can issue it for a student who meets the same rules.
export async function issue(req, res) {
  const course = await getManagedCourse(req.user, req.params.courseId);
  res.status(201).json(await issueForCourse(req.body.student, course));
}

export async function listCertificates(req, res) {
  const filter = {};
  if (req.user.role === 'student') filter.student = req.user._id;
  if (req.user.role === 'trainer') filter.source = { $in: await Course.find({ trainer: req.user._id }).distinct('_id') };
  if (req.query.type) filter.type = req.query.type;
  if (req.query.search) filter.$or = ['studentName', 'title', 'certificateId'].map((field) => ({ [field]: contains(req.query.search) }));
  const page = getPage(req, 12);
  const [items, total] = await Promise.all([Certificate.find(filter).sort('-issuedAt _id').skip(page.skip).limit(page.limit), Certificate.countDocuments(filter)]);
  res.json(pageResult(items, total, page));
}

export async function downloadCertificate(req, res) {
  const certificate = await Certificate.findById(req.params.id);
  if (!certificate) throw new HttpError(404, 'Certificate not found.');
  const isTrainer = req.user.role === 'trainer' && certificate.type === 'course' && (await Course.exists({ _id: certificate.source, trainer: req.user._id }));
  if (!sameId(certificate.student, req.user) && req.user.role !== 'admin' && !isTrainer) throw new HttpError(403, 'This certificate belongs to someone else.');
  if (certificate.revoked) throw new HttpError(410, 'This certificate was cancelled.');
  await certificatePdf(res, certificate);
}

export async function setRevoked(req, res) {
  const certificate = await Certificate.findByIdAndUpdate(req.params.id, { revoked: req.body.revoked }, { returnDocument: 'after' });
  if (!certificate) throw new HttpError(404, 'Certificate not found.');
  res.json(certificate);
}
