import EmptyState from './EmptyState.jsx';
import SubscriptionCard from './SubscriptionCard.jsx';

export default function SubscriptionList({ items, busy, onEdit, onDelete }) {
  if (!items.length) return <EmptyState />;
  return (
    <ul className="subscription-list" aria-busy={busy}>
      {items.map((subscription) => (
        <SubscriptionCard
          key={subscription._id}
          subscription={subscription}
          disabled={busy}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
