import mongoose from 'mongoose';

// One record for every private file. The access rule depends on "purpose".
// See utils/fileAccess.js for the rules.
const storedFileSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, enum: ['material', 'assignment', 'submission', 'chat', 'resume', 'report'], required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application' },
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: String,
    size: Number,
  },
  { timestamps: true }
);

export default mongoose.model('StoredFile', storedFileSchema);
