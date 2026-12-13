import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
    passwordHash: { type: String, required: true, select: false },
    reminderTime: {
      type: String,
      default: '09:00',
      match: [/^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/, 'Reminder time must use a 15-minute interval'],
    },
  },
  { timestamps: true },
);

export default mongoose.model('User', userSchema);
