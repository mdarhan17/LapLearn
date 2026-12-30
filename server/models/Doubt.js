import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 3000 },
  },
  { timestamps: true }
);

const doubtSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    text: { type: String, default: '' },
    solved: { type: Boolean, default: false },
    answers: [answerSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Doubt', doubtSchema);
