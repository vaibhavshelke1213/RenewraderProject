import Subscription from '../model.js';
import { logger as defaultLogger } from '../utils/logger.js';

const DAYS_BEFORE_RENEWAL = 2;
const DEFAULT_REMINDER_TIME = '09:00';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function dateInTimezone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addCalendarDays(dateOnly, days) {
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new Error('dateOnly must be a valid YYYY-MM-DD date');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function timeInTimezone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.hour}:${values.minute}`;
}

export function hasReminderTimePassed(date, timeZone, reminderTime = DEFAULT_REMINDER_TIME) {
  return timeInTimezone(date, timeZone) >= reminderTime;
}

export async function sendDueRenewalReminders({
  now = new Date(),
  timeZone,
  sendEmail,
  logger = defaultLogger,
}) {
  if (typeof sendEmail !== 'function') throw new TypeError('sendEmail must be a function');

  const renewalDate = addCalendarDays(dateInTimezone(now, timeZone), DAYS_BEFORE_RENEWAL);
  const renewalStart = new Date(`${renewalDate}T00:00:00.000Z`);
  const renewalEnd = new Date(renewalStart.getTime() + ONE_DAY_MS);
  const subscriptions = await Subscription.find({
    nextRenewal: { $gte: renewalStart, $lt: renewalEnd },
    reminderSentFor: { $ne: renewalDate },
  }).populate({ path: 'ownerId', select: 'name email reminderTime' });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const subscription of subscriptions) {
    const user = subscription.ownerId;
    if (user && !hasReminderTimePassed(now, timeZone, user.reminderTime ?? DEFAULT_REMINDER_TIME)) continue;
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
        renewalDate,
      });
      await Subscription.updateOne(
        {
          _id: subscription._id,
          nextRenewal: subscription.nextRenewal,
          reminderSentFor: { $ne: renewalDate },
        },
        { $set: { reminderSentFor: renewalDate } },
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

  return { renewalDate, sent, failed, skipped };
}
