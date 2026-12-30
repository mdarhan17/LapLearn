import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    certificateId: { type: String, required: true, unique: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['course', 'internship'], required: true },
    // Id of the course or the application. Together with student it must be unique.
    source: { type: mongoose.Schema.Types.ObjectId, required: true },
    studentName: { type: String, required: true }, // saved, so a later name change does not alter it
    title: { type: String, required: true },
    issuedAt: { type: Date, default: Date.now },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);
certificateSchema.index({ student: 1, source: 1 }, { unique: true });

export default mongoose.model('Certificate', certificateSchema);
