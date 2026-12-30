import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    scope: { type: String, enum: ['all', 'course', 'batch'], required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Announcement', announcementSchema);
