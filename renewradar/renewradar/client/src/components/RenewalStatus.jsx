import { calculateDaysUntilRenewal } from '../utils/dateUtils.js';

export default function RenewalStatus({ renewalDate }) {
  const days = calculateDaysUntilRenewal(renewalDate);
  const text =
    days < 0 ? `Overdue by ${-days} day(s)` : days === 0 ? 'Renews today' : `Renews in ${days} day(s)`;
  const status = days < 0 ? 'overdue' : days <= 7 ? 'soon' : 'upcoming';
  return <small className={`renewal-status renewal-status--${status}`}>{text}</small>;
}
