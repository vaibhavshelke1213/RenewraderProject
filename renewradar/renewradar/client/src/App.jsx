import { useEffect, useState } from 'react';
import { api } from './api.js';
import SubscriptionForm from './SubscriptionForm.jsx';

const money = (n) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const daysUntil = (date) => Math.round((Date.parse(date.slice(0, 10)) - Date.parse(new Date().toLocaleDateString('en-CA'))) / 864e5);
const due = (d) => d < 0 ? `Overdue by ${-d} day(s)` : d === 0 ? 'Renews today' : `Renews in ${d} day(s)`;

export default function App() {
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function run(action) {
    try {
      setError('');
      await action?.();
      setData(await api());
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }
  useEffect(() => { run(); }, []);

  async function save(form) {
    const ok = await run(() => api(editing ? `/${editing._id}` : '', editing ? 'PUT' : 'POST', { ...form, amount: Number(form.amount) }));
    if (ok) setEditing(null);
    return ok;
  }

  return (
    <main>
      <h1>RenewRadar</h1>
      {data && <p className="total">{money(data.monthlyTotal)} <span>per month</span></p>}
      <SubscriptionForm key={editing?._id ?? 'new'} initial={editing} onSave={save} onCancel={() => setEditing(null)} />
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data?.items.length === 0 && <p>No subscriptions yet. Add your first one above.</p>}
      <ul>
        {data?.items.map((s) => {
          const days = daysUntil(s.nextRenewal);
          return (
            <li key={s._id} className={days <= 7 ? 'soon' : ''}>
              <div><strong>{s.name}</strong><small>{due(days)}</small></div>
              <span>{money(s.amount)} {s.cycle}</span>
              <button onClick={() => setEditing(s)}>Edit</button>
              <button onClick={() => window.confirm(`Delete ${s.name}?`) && run(async () => { await api(`/${s._id}`, 'DELETE'); if (editing?._id === s._id) setEditing(null); })}>Delete</button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
