import { formatCurrency } from '../utils/currencyUtils.js';
import { calculateDaysUntilRenewal } from '../utils/dateUtils.js';
import RenewalStatus from './RenewalStatus.jsx';

export default function SubscriptionCard({ subscription, disabled, onEdit, onDelete }) {
  const days = calculateDaysUntilRenewal(subscription.nextRenewal);
  const statusClass = days < 0 ? 'overdue' : days <= 7 ? 'soon' : 'upcoming';
  const reminder = subscription.reminderAt
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(subscription.reminderAt))
    : null;
  return (
    <li className={`subscription-card subscription-card--${statusClass}`}>
      <span className="subscription-card__logo" aria-hidden="true">
        {subscription.name.trim().charAt(0).toUpperCase()}
      </span>
      <div className="subscription-card__identity">
        <strong>{subscription.name}</strong>
        <span className="subscription-card__cycle">{subscription.cycle} plan</span>
        {reminder && <span className="subscription-card__reminder">Email reminder: {reminder}</span>}
      </div>
      <div className="subscription-card__renewal">
        <RenewalStatus renewalDate={subscription.nextRenewal} />
      </div>
      <span className="subscription-card__amount">
        {formatCurrency(subscription.amount)}{' '}
        <small>/ {subscription.cycle === 'yearly' ? 'year' : 'month'}</small>
      </span>
      <button
        className="icon-button"
        aria-label="Edit"
        disabled={disabled}
        onClick={() => onEdit(subscription)}
      >
        Edit
      </button>
      <button
        className="icon-button icon-button--delete"
        aria-label="Delete"
        disabled={disabled}
        onClick={() => onDelete(subscription)}
      >
        Delete
      </button>
    </li>
  );
}
