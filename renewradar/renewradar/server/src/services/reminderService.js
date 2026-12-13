import Subscription from '../model.js';
import { logger as defaultLogger } from '../utils/logger.js';

export async function sendDueRenewalReminders({
  now = new Date(),
  timeZone,
  sendEmail,
  logger = defaultLogger,
}) {
  if (typeof sendEmail !== 'function') throw new TypeError('sendEmail must be a function');

  const subscriptions = await Subscription.find({
    reminderAt: { $lte: now },
    $expr: { $ne: ['$reminderSentFor', '$reminderAt'] },
  })
    .select('+reminderSentFor')
    .populate({ path: 'ownerId', select: 'name email' });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const subscription of subscriptions) {
    const user = subscription.ownerId;
    if (!user?.email) {
      skipped += 1;
      logger.warn('renewal_reminder_missing_recipient', { subscriptionId: subscription.id });
      continue;
    }

    try {
      await sendEmail({
        to: user.email,
        recipientName: user.name,
        subscription: { name: subscription.name, amount: subscription.amount, cycle: subscription.cycle },
        renewalDate: new Intl.DateTimeFormat('en-CA', {
          timeZone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(subscription.nextRenewal),
        reminderDateTime: new Intl.DateTimeFormat('en-IN', {
          timeZone,
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(subscription.reminderAt),
      });
      await Subscription.updateOne(
        {
          _id: subscription._id,
          reminderAt: subscription.reminderAt,
          $expr: { $ne: ['$reminderSentFor', '$reminderAt'] },
        },
        { $set: { reminderSentFor: subscription.reminderAt } },
      );
      sent += 1;
    } catch (error) {
      failed += 1;
      logger.error('renewal_reminder_delivery_failed', {
        subscriptionId: subscription.id,
        errorName: error.name || 'Error',
      });
    }
  }

  return { sent, failed, skipped };
}
