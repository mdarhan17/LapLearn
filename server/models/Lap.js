import mongoose from 'mongoose';

// A Lap is one module of a course.
const lapSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
  },
  { timestamps: true }
);
lapSchema.index({ course: 1, order: 1 });

export default mongoose.model('Lap', lapSchema);
