import mongoose from 'mongoose';

// Material is kept inside the lesson, because it is always shown with its lesson.
const materialSchema = new mongoose.Schema({
  title: { type: String, required: true },
  kind: { type: String, enum: ['file', 'link'], required: true },
  file: { type: mongoose.Schema.Types.ObjectId, ref: 'StoredFile' },
  url: String,
});

const lessonSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lap: { type: mongoose.Schema.Types.ObjectId, ref: 'Lap', required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: '' }, // lesson notes. The AI helper reads this text.
    videoUrl: { type: String, default: '' },
    minutes: { type: Number, default: 20 },
    order: { type: Number, required: true },
    materials: [materialSchema],
    // AI summary. Students see it only after the trainer publishes it.
    summary: { type: String, default: '' },
    summaryPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);
lessonSchema.index({ lap: 1, order: 1 });

export default mongoose.model('Lesson', lessonSchema);
