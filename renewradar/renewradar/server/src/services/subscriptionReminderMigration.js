import Subscription from '../model.js';
import { logger as defaultLogger } from '../utils/logger.js';

function defaultReminderAt(nextRenewal) {
  const reminderAt = new Date(nextRenewal);
  reminderAt.setUTCDate(reminderAt.getUTCDate() - 2);
  reminderAt.setUTCHours(3, 30, 0, 0);
  return reminderAt;
}

export async function backfillSubscriptionReminders({ now = new Date(), logger = defaultLogger } = {}) {
  const cursor = Subscription.collection.find(
    { reminderAt: { $exists: false }, nextRenewal: { $type: 'date' } },
    { projection: { _id: 1, nextRenewal: 1, reminderSentFor: 1 } },
  );
  let migrated = 0;

  for await (const subscription of cursor) {
    const reminderAt = defaultReminderAt(subscription.nextRenewal);
    const renewalDate = subscription.nextRenewal.toISOString().slice(0, 10);
    const wasSentByPreviousScheduler = subscription.reminderSentFor === renewalDate;
    const shouldSkipPastReminder = reminderAt <= now;
    const update = { reminderAt };
    if (wasSentByPreviousScheduler || shouldSkipPastReminder) {
      update.reminderSentFor = reminderAt;
    }

    const result = await Subscription.collection.updateOne(
      { _id: subscription._id, reminderAt: { $exists: false } },
      { $set: update },
    );
    migrated += result.modifiedCount;
  }

  if (migrated) logger.info('subscription_reminders_backfilled', { count: migrated });
  return migrated;
}
