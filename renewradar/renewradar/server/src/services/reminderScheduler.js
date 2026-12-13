import cron from 'node-cron';
import { hasReminderTimePassed, sendDueRenewalReminders } from './reminderService.js';
import { logger as defaultLogger } from '../utils/logger.js';

export function startRenewalReminderScheduler({ timeZone, sendEmail, logger = defaultLogger }) {
  let running = false;

  const run = async () => {
    if (running || !hasReminderTimePassed(new Date(), timeZone)) return;
    running = true;
    try {
      const result = await sendDueRenewalReminders({ timeZone, sendEmail, logger });
      logger.info('renewal_reminders_processed', result);
    } catch (error) {
      logger.error('renewal_reminder_job_failed', { errorName: error.name || 'Error' });
    } finally {
      running = false;
    }
  };

  const task = cron.schedule('*/15 * * * *', run, { timezone: timeZone });
  void run();

  return { stop: () => task.stop() };
}
