import mongoose from 'mongoose';

const internshipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true }, // the role
    domain: { type: String, required: true, index: true },
    description: { type: String, required: true },
    skills: [String],
    durationWeeks: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'online' },
    location: { type: String, default: '' },
    payType: { type: String, enum: ['stipend', 'fee', 'unpaid'], default: 'unpaid' },
    amount: { type: Number, default: 0, min: 0 }, // stipend per month, or one-time fee
    seats: { type: Number, required: true, min: 1 },
    seatsTaken: { type: Number, default: 0, min: 0 },
    lastDate: { type: Date, required: true },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['draft', 'open', 'closed'], default: 'open' },
  },
  { timestamps: true }
);

export default mongoose.model('Internship', internshipSchema);
