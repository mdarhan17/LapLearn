import mongoose from 'mongoose';

const workLogSchema = new mongoose.Schema(
  {
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    period: { type: String, enum: ['daily', 'weekly'], default: 'daily' },
    date: { type: Date, required: true },
    hours: { type: Number, required: true, min: 0.5, max: 100 },
    text: { type: String, required: true },
    githubLink: { type: String, default: '' },
    mentorComment: { type: String, default: '' },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('WorkLog', workLogSchema);
