import { formatDateOnly, calculateDaysUntilRenewal } from './dateUtils.js';

export function calculateMonthlyTotal(items) {
  const total = items.reduce(
    (sum, item) => sum + (item.cycle === 'yearly' ? item.amount / 12 : item.amount),
    0,
  );
  return Math.round(total * 100) / 100;
}

export function sortSubscriptions(items) {
  return [...items].sort(
    (left, right) =>
      formatDateOnly(left.nextRenewal).localeCompare(formatDateOnly(right.nextRenewal)) ||
      String(left._id).localeCompare(String(right._id)),
  );
}

export function getRenewalState(subscription, today) {
  const days = calculateDaysUntilRenewal(subscription.nextRenewal, today);
  if (days < 0) return 'overdue';
  if (days <= 7) return 'due-soon';
  return 'upcoming';
}
