const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseDateOnly(value) {
  if (!isValidDateString(value)) {
    throw new RangeError('Expected a valid date in YYYY-MM-DD format');
  }
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(value) {
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) throw new RangeError('Expected a valid date');
    return value.toISOString().slice(0, 10);
  }
  if (isValidDateString(value)) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const datePart = value.slice(0, 10);
    if (!isValidDateString(datePart)) throw new RangeError('Expected a valid date string');
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return date.toISOString().slice(0, 10);
  }
  throw new RangeError('Expected a valid date or date string');
}

export function getTodayDateString(now = new Date()) {
  return formatDateOnly(now);
}

export function calculateDaysUntilRenewal(renewalDate, today = getTodayDateString()) {
  const renewal = parseDateOnly(formatDateOnly(renewalDate));
  const current = parseDateOnly(formatDateOnly(today));
  return Math.round((renewal.getTime() - current.getTime()) / MILLISECONDS_PER_DAY);
}

export function getRenewalStatus(renewalDate, today = getTodayDateString()) {
  const daysUntil = calculateDaysUntilRenewal(renewalDate, today);
  if (daysUntil < 0) return 'overdue';
  if (daysUntil === 0) return 'today';
  return 'upcoming';
}

export function isRenewalOverdue(renewalDate, today = getTodayDateString()) {
  return calculateDaysUntilRenewal(renewalDate, today) < 0;
}
