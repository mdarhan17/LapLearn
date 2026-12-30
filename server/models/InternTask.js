import mongoose from 'mongoose';

const internTaskSchema = new mongoose.Schema(
  {
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    kind: { type: String, enum: ['task', 'project'], default: 'task' },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dueAt: { type: Date, required: true },
    status: { type: String, enum: ['assigned', 'submitted', 'approved', 'changes'], default: 'assigned' },
    workLink: { type: String, default: '' },
    workNote: { type: String, default: '' },
    feedback: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('InternTask', internTaskSchema);
