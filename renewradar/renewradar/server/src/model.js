import mongoose from 'mongoose';
import { MAX_SUBSCRIPTION_AMOUNT } from './utils/subscriptionValidator.js';

function defaultReminderAt() {
  if (!this.nextRenewal) return undefined;
  const reminder = new Date(this.nextRenewal);
  reminder.setUTCDate(reminder.getUTCDate() - 2);
  reminder.setUTCHours(3, 30, 0, 0);
  return reminder;
}

const schema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [60, 'Name is too long'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be above 0'],
      max: [MAX_SUBSCRIPTION_AMOUNT, `Amount must not exceed INR ${MAX_SUBSCRIPTION_AMOUNT}`],
    },
    cycle: {
      type: String,
      enum: { values: ['monthly', 'yearly'], message: 'Cycle must be monthly or yearly' },
      default: 'monthly',
    },
    nextRenewal: { type: Date, required: [true, 'Renewal date is required'] },
    reminderAt: { type: Date, required: true, default: defaultReminderAt, index: true },
    reminderSentFor: { type: Date, select: false },
  },
  { timestamps: true },
);

export default mongoose.model('Subscription', schema);
