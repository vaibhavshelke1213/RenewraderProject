import { calculateDaysUntilRenewal } from '../utils/dateUtils.js';

export default function RenewalStatus({ renewalDate }) {
  const days = calculateDaysUntilRenewal(renewalDate);
  const text =
    days < 0 ? `Overdue by ${-days} day(s)` : days === 0 ? 'Renews today' : `Renews in ${days} day(s)`;
  return <small>{text}</small>;
}
