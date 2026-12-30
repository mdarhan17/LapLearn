import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    attemptNo: { type: Number, required: true },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    submittedAt: Date,
    answers: [Number], // chosen option for each question, -1 means skipped
    score: { type: Number, default: 0 },
    percent: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    status: { type: String, enum: ['running', 'submitted', 'expired'], default: 'running' },
  },
  { timestamps: true }
);
quizAttemptSchema.index({ quiz: 1, student: 1, attemptNo: 1 }, { unique: true });

export default mongoose.model('QuizAttempt', quizAttemptSchema);
