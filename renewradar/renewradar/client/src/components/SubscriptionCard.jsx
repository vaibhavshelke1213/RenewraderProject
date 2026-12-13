import { formatCurrency } from '../utils/currencyUtils.js';
import { calculateDaysUntilRenewal } from '../utils/dateUtils.js';
import RenewalStatus from './RenewalStatus.jsx';

export default function SubscriptionCard({ subscription, disabled, onEdit, onDelete }) {
  const days = calculateDaysUntilRenewal(subscription.nextRenewal);
  return (
    <li className={days <= 7 ? 'soon' : ''}>
      <div>
        <strong>{subscription.name}</strong>
        <RenewalStatus renewalDate={subscription.nextRenewal} />
      </div>
      <span>
        {formatCurrency(subscription.amount)} {subscription.cycle}
      </span>
      <button disabled={disabled} onClick={() => onEdit(subscription)}>
        Edit
      </button>
      <button disabled={disabled} onClick={() => onDelete(subscription)}>
        Delete
      </button>
    </li>
  );
}
