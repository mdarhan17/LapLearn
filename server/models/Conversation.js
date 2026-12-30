import mongoose from 'mongoose';

// One conversation for each student and trainer pair.
const conversationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lastText: { type: String, default: '' },
    lastAt: Date,
  },
  { timestamps: true }
);
conversationSchema.index({ student: 1, trainer: 1 }, { unique: true });

export default mongoose.model('Conversation', conversationSchema);
