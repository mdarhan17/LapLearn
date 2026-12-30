import { Notification } from '../models/index.js';
import { getPage, pageResult } from '../utils/helpers.js';

export async function listNotifications(req, res) {
  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.isRead = false;
  const page = getPage(req, 20);
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort('-createdAt _id').skip(page.skip).limit(page.limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ ...pageResult(items, total, page), unread });
}

export async function readOne(req, res) {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { isRead: true });
  res.json({ ok: true });
}

export async function readAll(req, res) {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ ok: true });
}
