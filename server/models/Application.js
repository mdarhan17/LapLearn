import mongoose from 'mongoose';

export const APPLICATION_STATUSES = ['Applied', 'Shortlisted', 'Selected', 'Rejected', 'Ongoing', 'Completed'];

const applicationSchema = new mongoose.Schema(
  {
    internship: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'StoredFile', required: true },
    note: { type: String, default: '' },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'Applied', index: true },
    history: [{ status: String, at: { type: Date, default: Date.now } }],
    startDate: Date,
    offerNumber: String,
    githubLink: { type: String, default: '' },
    finalReport: { type: mongoose.Schema.Types.ObjectId, ref: 'StoredFile' },
    score: { type: Number, min: 0, max: 100 },
    evaluation: { type: String, default: '' },
  },
  { timestamps: true }
);
applicationSchema.index({ internship: 1, student: 1 }, { unique: true });

export default mongoose.model('Application', applicationSchema);
