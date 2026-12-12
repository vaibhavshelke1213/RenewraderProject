import { useState } from 'react';

const empty = { name: '', amount: '', cycle: 'monthly', nextRenewal: '' };

export default function SubscriptionForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial ? { ...initial, nextRenewal: initial.nextRenewal.slice(0, 10) } : empty);
  const [busy, setBusy] = useState(false);
  const field = (key) => ({ value: form[key], required: true, onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    if (await onSave(form) && !initial) setForm(empty);
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <label>Name<input {...field('name')} maxLength={60} /></label>
      <label>Amount (₹)<input {...field('amount')} type="number" min="0.01" step="0.01" /></label>
      <label>Billed<select {...field('cycle')}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>
      <label>Next renewal<input {...field('nextRenewal')} type="date" /></label>
      <button disabled={busy}>{initial ? 'Save changes' : 'Add subscription'}</button>
      {initial && <button type="button" onClick={onCancel}>Cancel</button>}
    </form>
  );
}
