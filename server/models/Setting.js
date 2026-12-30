import mongoose from 'mongoose';

// There is only one settings record. The admin edits it on the Site settings page.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    supportEmail: { type: String, default: 'hello@laplearn.example' },
    supportPhone: { type: String, default: '' },
    address: { type: String, default: '' },
    registrationOpen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Reads the record and creates it the first time.
settingSchema.statics.load = function () {
  return this.findOneAndUpdate({ key: 'main' }, {}, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
};

export default mongoose.model('Setting', settingSchema);
