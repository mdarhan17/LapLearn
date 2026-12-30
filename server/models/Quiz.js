import mongoose from 'mongoose';

// Questions are kept inside the quiz, because they are never used alone.
const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: { type: [String], required: true },
  correct: { type: Number, required: true }, // position of the right option, starts at 0
  explanation: { type: String, default: '' },
});

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true },
    timeLimitMin: { type: Number, default: 10, min: 1, max: 180 },
    attemptLimit: { type: Number, default: 2, min: 1, max: 20 },
    passPercent: { type: Number, default: 50, min: 0, max: 100 },
    published: { type: Boolean, default: false },
    madeByAi: { type: Boolean, default: false },
    questions: [questionSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Quiz', quizSchema);
