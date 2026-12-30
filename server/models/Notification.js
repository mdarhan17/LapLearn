import mongoose from 'mongoose';
import { NOTIFICATION_TYPES } from './User.js';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    text: { type: String, default: '' },
    link: { type: String, default: '' }, // page to open inside the app
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
