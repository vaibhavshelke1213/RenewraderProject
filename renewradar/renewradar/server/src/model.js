import mongoose from 'mongoose';
import { MAX_SUBSCRIPTION_AMOUNT } from './utils/subscriptionValidator.js';

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: [60, 'Name is too long'] },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be above 0'],
    max: [MAX_SUBSCRIPTION_AMOUNT, `Amount must not exceed INR ${MAX_SUBSCRIPTION_AMOUNT}`],
  },
  cycle: { type: String, enum: { values: ['monthly', 'yearly'], message: 'Cycle must be monthly or yearly' }, default: 'monthly' },
  nextRenewal: { type: Date, required: [true, 'Renewal date is required'] },
  reminderSentFor: { type: String, select: false },
}, { timestamps: true });

export default mongoose.model('Subscription', schema);
