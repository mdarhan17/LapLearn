import mongoose from 'mongoose';

export const CATEGORIES = ['Web Development', 'Data Science', 'AI and ML', 'Cloud', 'Cybersecurity', 'Design', 'Programming', 'Business'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    level: { type: String, enum: LEVELS, default: 'Beginner' },
    duration: { type: String, default: '8 weeks' },
    fee: { type: Number, default: 0, min: 0 },
    thumbnail: { type: String, default: '' },
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    syllabus: [String], // short "what you will learn" points
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft', index: true },

    // Rules a student must meet to get the certificate
    minAttendance: { type: Number, default: 75, min: 0, max: 100 },
    requireAssignments: { type: Boolean, default: true },
    requireQuizzes: { type: Boolean, default: false },

    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Course', courseSchema);
