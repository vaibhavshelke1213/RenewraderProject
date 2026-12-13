export default function EmptyState() {
  return (
    <div className="empty-state">
      <span className="empty-state__icon" aria-hidden="true">
        ✦
      </span>
      <h3>No subscriptions yet</h3>
      <p>No subscriptions yet. Add your first one above.</p>
    </div>
  );
}
