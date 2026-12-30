import mongoose from 'mongoose';

// Each amount the student pays is one entry with its own receipt.
const entrySchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 1 },
  method: { type: String, enum: ['Cash', 'UPI', 'Bank transfer', 'Card', 'Cheque'], required: true },
  reference: { type: String, default: '' },
  date: { type: Date, default: Date.now },
  receiptNo: { type: String, required: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const paymentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    itemType: { type: String, enum: ['course', 'internship'], required: true },
    source: { type: mongoose.Schema.Types.ObjectId, required: true }, // enrollment or application id
    title: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    paid: { type: Number, default: 0, min: 0 },
    entries: [entrySchema],
  },
  { timestamps: true, toJSON: { virtuals: true } }
);
paymentSchema.index({ source: 1 }, { unique: true });
paymentSchema.virtual('balance').get(function () {
  return this.amount - this.paid;
});

export default mongoose.model('Payment', paymentSchema);
