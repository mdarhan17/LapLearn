import mongoose from 'mongoose';

// One record per student and lesson. It also keeps the student's private note.
const lessonProgressSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
    completed: { type: Boolean, default: false },
    completedAt: Date,
    note: { type: String, default: '' },
    xpGiven: { type: Boolean, default: false }, // points are given only once
  },
  { timestamps: true }
);
lessonProgressSchema.index({ student: 1, lesson: 1 }, { unique: true });
lessonProgressSchema.index({ student: 1, course: 1 });

export default mongoose.model('LessonProgress', lessonProgressSchema);
