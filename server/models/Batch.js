import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    name: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    timing: { type: String, required: true },
    seatLimit: { type: Number, required: true, min: 1 },
    seatsTaken: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Batch', batchSchema);
