// Data for the public website. No login needed.
import { aiEnabled } from '../config/env.js';
import { Batch, Certificate, ContactMessage, Course, Enrollment, Internship, Lap, Lesson, Review, Setting, User } from '../models/index.js';
import { canManageCourse, canManageInternship } from '../utils/access.js';
import { contains, getPage, pageResult } from '../utils/helpers.js';
import HttpError from '../utils/HttpError.js';
import { allAdmins, notify } from '../utils/notify.js';

export async function home(req, res) {
  const today = new Date();
  const [courses, internships, trainers, students, courseCount, internshipCount, certificates, reviews] = await Promise.all([
    Course.find({ status: 'published' }).sort('-ratingAverage -createdAt').limit(6).populate('trainer', 'name avatar'),
    Internship.find({ status: 'open', lastDate: { $gte: today } }).sort('lastDate').limit(3).populate('mentor', 'name avatar'),
    User.find({ role: 'trainer', isActive: true }).limit(4).select('name avatar expertise bio'),
    User.countDocuments({ role: 'student' }),
    Course.countDocuments({ status: 'published' }),
    Internship.countDocuments({ status: 'open', lastDate: { $gte: today } }),
    Certificate.countDocuments({ revoked: false }),
    Review.find({ courseRating: { $gte: 4 }, comment: { $ne: '' } }).sort('-createdAt').limit(6).populate('student', 'name avatar').populate('course', 'title'),
  ]);
  res.json({ courses, internships, trainers, reviews, counts: { students, courses: courseCount, internships: internshipCount, certificates } });
}

export async function siteInfo(req, res) {
  const { supportEmail, supportPhone, address, registrationOpen } = await Setting.load();
  const isEmpty = (await User.estimatedDocumentCount()) === 0;
  res.json({ supportEmail, supportPhone, address, registrationOpen, isEmpty, aiEnabled: aiEnabled() });
}

export async function listCourses(req, res) {
  const { search, category, level, price, sort } = req.query;
  const filter = { status: 'published' };
  if (search) filter.$or = [{ title: contains(search) }, { description: contains(search) }];
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (price === 'free') filter.fee = 0;
  if (price === 'paid') filter.fee = { $gt: 0 };
  const order = { rating: '-ratingAverage', low: 'fee', high: '-fee' }[sort] || '-createdAt';
  const page = getPage(req, 9);
  const [items, total] = await Promise.all([
    Course.find(filter).sort(`${order} _id`).skip(page.skip).limit(page.limit).populate('trainer', 'name avatar'),
    Course.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page));
}

export async function courseDetails(req, res) {
  const course = await Course.findById(req.params.id).populate('trainer', 'name avatar expertise bio');
  const visible = course && (course.status === 'published' || (req.user && canManageCourse(req.user, course)));
  if (!visible) throw new HttpError(404, 'Course not found.');
  const [laps, lessons, batches, reviews, enrollment] = await Promise.all([
    Lap.find({ course: course._id }).sort('order').lean(),
    // Titles only. The lesson content is for enrolled students.
    Lesson.find({ course: course._id }).sort('order').select('title lap minutes').lean(),
    Batch.find({ course: course._id, endDate: { $gte: new Date() } }).sort('startDate'),
    Review.find({ course: course._id }).sort('-createdAt').limit(10).populate('student', 'name avatar'),
    req.user ? Enrollment.findOne({ student: req.user._id, course: course._id }) : null,
  ]);
  laps.forEach((lap) => (lap.lessons = lessons.filter((lesson) => String(lesson.lap) === String(lap._id))));
  res.json({ course, laps, batches, reviews, enrollment });
}

export async function listInternships(req, res) {
  const { search, mode, domain, payType } = req.query;
  const filter = { status: 'open', lastDate: { $gte: new Date() } };
  if (search) filter.$or = [{ title: contains(search) }, { domain: contains(search) }, { skills: contains(search) }];
  if (mode) filter.mode = mode;
  if (domain) filter.domain = domain;
  if (payType) filter.payType = payType;
  const page = getPage(req, 9);
  const [items, total, domains] = await Promise.all([
    Internship.find(filter).sort('lastDate _id').skip(page.skip).limit(page.limit).populate('mentor', 'name avatar'),
    Internship.countDocuments(filter),
    Internship.find({ status: 'open' }).distinct('domain'),
  ]);
  res.json({ ...pageResult(items, total, page), domains });
}

export async function internshipDetails(req, res) {
  const internship = await Internship.findById(req.params.id).populate('mentor', 'name avatar expertise bio');
  const visible = internship && (internship.status !== 'draft' || (req.user && canManageInternship(req.user, internship)));
  if (!visible) throw new HttpError(404, 'Internship not found.');
  res.json(internship);
}

export async function listTrainers(req, res) {
  const trainers = await User.find({ role: 'trainer', isActive: true }).select('name avatar expertise bio linkedin github').lean();
  const [courses, ratings] = await Promise.all([
    Course.find({ status: 'published' }).select('title trainer').lean(),
    Review.aggregate([{ $group: { _id: '$trainer', average: { $avg: '$trainerRating' }, count: { $sum: 1 } } }]),
  ]);
  trainers.forEach((trainer) => {
    trainer.courses = courses.filter((course) => String(course.trainer) === String(trainer._id));
    const rating = ratings.find((item) => String(item._id) === String(trainer._id));
    trainer.rating = rating ? Math.round(rating.average * 10) / 10 : 0;
    trainer.ratingCount = rating?.count || 0;
  });
  res.json(trainers);
}

export async function sendContact(req, res) {
  await ContactMessage.create(req.body);
  await notify(await allAdmins(), { type: 'message', title: 'New contact message', text: req.body.subject, link: '/app/contact-messages' });
  res.status(201).json({ message: 'Thank you. We received your message.' });
}

// Shows only the name, the course and the date.
export async function verifyCertificate(req, res) {
  const certificate = await Certificate.findOne({ certificateId: String(req.params.code).trim().toUpperCase() });
  if (!certificate) throw new HttpError(404, 'No certificate has this ID. Please check the ID and try again.');
  if (certificate.revoked) throw new HttpError(410, 'This certificate was cancelled and is not valid.');
  res.json({ name: certificate.studentName, course: certificate.title, date: certificate.issuedAt });
}
