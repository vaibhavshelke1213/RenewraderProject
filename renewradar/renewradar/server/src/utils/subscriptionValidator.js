export const MAX_SUBSCRIPTION_AMOUNT = 10_000_000;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REMINDER_AT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const DEFAULT_REMINDER_HOUR_UTC = 3;
const DEFAULT_REMINDER_MINUTE_UTC = 30;
const ALLOWED_FIELDS = new Set(['name', 'amount', 'cycle', 'nextRenewal', 'reminderAt']);

export class SubscriptionInputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SubscriptionInputError';
    this.statusCode = 400;
    this.code = 'VALIDATION_ERROR';
  }
}

export function isValidDateOnly(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isValidReminderAt(value) {
  if (typeof value !== 'string' || !REMINDER_AT_PATTERN.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value && date.getUTCMinutes() % 15 === 0;
}

function defaultReminderAt(renewalDate) {
  const reminder = new Date(`${renewalDate}T00:00:00.000Z`);
  reminder.setUTCDate(reminder.getUTCDate() - 2);
  reminder.setUTCHours(DEFAULT_REMINDER_HOUR_UTC, DEFAULT_REMINDER_MINUTE_UTC, 0, 0);
  return reminder.toISOString();
}

export function validateSubscriptionFields(fields, { partial = false } = {}) {
  const keys = Object.keys(fields);
  const unexpected = keys.filter((key) => !ALLOWED_FIELDS.has(key));
  if (unexpected.length) {
    throw new SubscriptionInputError(`Unexpected field: ${unexpected[0]}`);
  }
  if (partial && keys.length === 0) {
    throw new SubscriptionInputError('At least one subscription field is required');
  }

  const validated = {};
  if (Object.hasOwn(fields, 'name')) {
    if (typeof fields.name !== 'string') {
      throw new SubscriptionInputError('Name must be a string');
    }
    const name = fields.name.trim();
    if (!name) throw new SubscriptionInputError('Name is required');
    if (name.length > 60) throw new SubscriptionInputError('Name is too long');
    validated.name = name;
  }

  if (Object.hasOwn(fields, 'amount')) {
    const amount =
      typeof fields.amount === 'number' || (typeof fields.amount === 'string' && fields.amount.trim() !== '')
        ? Number(fields.amount)
        : NaN;
    if (!Number.isFinite(amount) || amount < 0.01) {
      throw new SubscriptionInputError('Amount must be a finite number above 0');
    }
    if (amount > MAX_SUBSCRIPTION_AMOUNT) {
      throw new SubscriptionInputError(
        `Amount must not exceed INR ${MAX_SUBSCRIPTION_AMOUNT.toLocaleString('en-IN')}`,
      );
    }
    validated.amount = amount;
  }

  if (Object.hasOwn(fields, 'cycle')) {
    if (!['monthly', 'yearly'].includes(fields.cycle)) {
      throw new SubscriptionInputError('Cycle must be monthly or yearly');
    }
    validated.cycle = fields.cycle;
  }

  if (Object.hasOwn(fields, 'nextRenewal')) {
    if (!isValidDateOnly(fields.nextRenewal)) {
      throw new SubscriptionInputError('Renewal date must be a valid YYYY-MM-DD date');
    }
    validated.nextRenewal = fields.nextRenewal;
  }

  if (Object.hasOwn(fields, 'reminderAt')) {
    if (!isValidReminderAt(fields.reminderAt)) {
      throw new SubscriptionInputError('Reminder date and time must be a valid ISO UTC date-time');
    }
    validated.reminderAt = fields.reminderAt;
  } else if (Object.hasOwn(validated, 'nextRenewal') && (!partial || Object.hasOwn(fields, 'nextRenewal'))) {
    validated.reminderAt = defaultReminderAt(validated.nextRenewal);
  }

  if (!partial) {
    for (const field of ['name', 'amount', 'nextRenewal']) {
      if (!Object.hasOwn(validated, field)) {
        throw new SubscriptionInputError(`${field} is required`);
      }
    }
  }
  return validated;
}
