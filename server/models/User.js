import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = ['material', 'session', 'assignment', 'marks', 'message', 'application', 'certificate', 'announcement', 'enrollment', 'payment'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // hashed, never sent to the browser
    role: { type: String, enum: ['admin', 'trainer', 'student'], default: 'student', index: true },
    isActive: { type: Boolean, default: true },
    // Only the very first user has isOwner = true. The unique index allows just one.
    isOwner: { type: Boolean },
    // Increased when the password changes, so old logins stop working.
    tokenVersion: { type: Number, default: 0, select: false },

    phone: { type: String, default: '' },
    avatar: { type: String, default: '' },
    bio: { type: String, default: '' },
    college: { type: String, default: '' },
    department: { type: String, default: '' },
    year: { type: String, default: '' },
    usn: { type: String, default: '' },
    skills: [String],
    linkedin: { type: String, default: '' },
    github: { type: String, default: '' },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'StoredFile' },
    expertise: { type: String, default: '' }, // used by trainers

    savedCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    mutedNotifications: [{ type: String, enum: NOTIFICATION_TYPES }],

    // Extra feature: points and daily streak
    xp: { type: Number, default: 0, index: true },
    streak: { type: Number, default: 0 },
    lastActiveDay: { type: String, default: '' },
    showOnLeaderboard: { type: Boolean, default: true },
    lastSeen: Date,
  },
  { timestamps: true }
);

userSchema.index({ isOwner: 1 }, { unique: true, sparse: true });
userSchema.index({ name: 'text', email: 'text' });

export default mongoose.model('User', userSchema);
