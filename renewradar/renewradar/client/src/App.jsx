import { useState } from 'react';
import DashboardSummary from './components/DashboardSummary.jsx';
import ErrorMessage from './components/ErrorMessage.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';
import ReminderTimeSettings from './components/ReminderTimeSettings.jsx';
import SubscriptionForm from './components/SubscriptionForm.jsx';
import SubscriptionList from './components/SubscriptionList.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { useSubscriptions } from './hooks/useSubscriptions.js';

export default function App() {
  const [editing, setEditing] = useState(null);
  const { user, updateReminderTime } = useAuth();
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
    <main className="dashboard">
      <div className="dashboard__intro">
        <div>
          <p className="eyebrow">YOUR MONEY, IN THE LOOP</p>
          <h1>Your subscriptions</h1>
          <p className="dashboard__subtitle">Keep every renewal in view, without the surprises.</p>
        </div>
        <div className="dashboard__intro-mark" aria-hidden="true">
          <span>↗</span>
        </div>
      </div>
      {data && <DashboardSummary monthlyTotal={data.monthlyTotal} items={data.items} />}
      {user && updateReminderTime && (
        <ReminderTimeSettings reminderTime={user.reminderTime} onSave={updateReminderTime} />
      )}
      <section className="workspace-grid" aria-label="Manage subscriptions">
        <section className="panel subscription-editor" aria-labelledby="editor-title">
          <div className="panel__heading">
            <div className="panel__icon panel__icon--mint" aria-hidden="true">
              ＋
            </div>
            <div>
              <h2 id="editor-title">{editing ? 'Edit subscription' : 'Add a subscription'}</h2>
              <p>{editing ? 'Update your billing details.' : 'Add a service to your renewal list.'}</p>
            </div>
          </div>
          <SubscriptionForm
            key={editing?._id ?? 'new'}
            initial={editing}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </section>
        <section className="panel subscriptions-panel" aria-labelledby="subscriptions-title">
          <div className="panel__heading subscriptions-panel__heading">
            <div>
              <p className="eyebrow">YOUR RECURRING BILLS</p>
              <h2 id="subscriptions-title">Subscription list</h2>
            </div>
            {data && (
              <span className="item-count">
                {data.items.length} {data.items.length === 1 ? 'service' : 'services'}
              </span>
            )}
          </div>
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
        </section>
      </section>
    </main>
  );
}
