const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_ONLY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    Number.isFinite(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function parseDateOnly(value) {
  if (!isValidDateString(value)) {
    throw new RangeError('Expected a valid date in YYYY-MM-DD format');
  }
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateOnly(value) {
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) throw new RangeError('Expected a valid date');
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (isValidDateString(value)) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const datePart = value.slice(0, 10);
    if (!isValidDateString(datePart)) throw new RangeError('Expected a valid date string');
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return formatDateOnly(date);
  }
  throw new RangeError('Expected a valid date or date string');
}

export function getTodayDateString(now = new Date()) {
  return formatDateOnly(now);
}

export function calculateDaysUntilRenewal(renewalDate, today = getTodayDateString()) {
  const renewal = parseDateOnly(formatDateOnly(renewalDate));
  const current = parseDateOnly(formatDateOnly(today));
  const utcRenewal = Date.UTC(renewal.getFullYear(), renewal.getMonth(), renewal.getDate());
  const utcCurrent = Date.UTC(current.getFullYear(), current.getMonth(), current.getDate());
  return Math.round((utcRenewal - utcCurrent) / MILLISECONDS_PER_DAY);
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
