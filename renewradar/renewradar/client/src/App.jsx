import { useState } from 'react';
import DashboardSummary from './components/DashboardSummary.jsx';
import ErrorMessage from './components/ErrorMessage.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';
import SubscriptionForm from './components/SubscriptionForm.jsx';
import SubscriptionList from './components/SubscriptionList.jsx';
import { useSubscriptions } from './hooks/useSubscriptions.js';

export default function App() {
  const [editing, setEditing] = useState(null);
  const { data, loading, error, busy, create, update, remove } = useSubscriptions();

  async function save(form) {
    const saved = editing ? await update(editing._id, form) : await create(form);
    if (saved) setEditing(null);
    return saved;
  }

  async function deleteSubscription(subscription) {
    if (!window.confirm(`Delete ${subscription.name}?`)) return;
    const deleted = await remove(subscription._id);
    if (deleted && editing?._id === subscription._id) setEditing(null);
  }

  return (
    <main>
      <h1>RenewRadar</h1>
      {data && <DashboardSummary monthlyTotal={data.monthlyTotal} />}
      <SubscriptionForm
        key={editing?._id ?? 'new'}
        initial={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      <ErrorMessage message={error} />
      {loading && <LoadingSpinner />}
      {data && (
        <SubscriptionList
          items={data.items}
          busy={busy}
          onEdit={setEditing}
          onDelete={deleteSubscription}
        />
      )}
    </main>
  );
}
