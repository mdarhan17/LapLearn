import mongoose from 'mongoose';

const liveSessionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
    title: { type: String, required: true, trim: true },
    startAt: { type: Date, required: true, index: true },
    durationMin: { type: Number, required: true, min: 5, max: 600 },
    link: { type: String, required: true },
    recordingUrl: { type: String, default: '' },
    status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled' },
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('LiveSession', liveSessionSchema);
