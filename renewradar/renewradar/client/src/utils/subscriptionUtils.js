import { formatDateOnly } from './dateUtils.js';

export function calculateMonthlyTotal(items) {
  const total = items.reduce((sum, item) => sum + (item.cycle === 'yearly' ? item.amount / 12 : item.amount), 0);
  return Math.round(total * 100) / 100;
}

export function sortSubscriptions(items) {
  return [...items].sort(
    (left, right) =>
      formatDateOnly(left.nextRenewal).localeCompare(formatDateOnly(right.nextRenewal)) ||
      left._id.localeCompare(right._id),
  );
}
