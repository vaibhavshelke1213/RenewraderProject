import { useRef, useState } from 'react';
import { formatDateOnly } from '../utils/dateUtils.js';

const empty = { name: '', amount: '', cycle: 'monthly', nextRenewal: '' };
const MAX_SUBSCRIPTION_AMOUNT = 10_000_000;

export default function SubscriptionForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(
    initial
      ? {
          name: initial.name,
          amount: initial.amount,
          cycle: initial.cycle,
          nextRenewal: formatDateOnly(initial.nextRenewal),
        }
      : { ...empty },
  );
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const submitLock = useRef(false);

  const field = (key) => ({
    value: form[key] ?? '',
    required: true,
    disabled: busy,
    onChange: (event) => setForm((current) => ({ ...current, [key]: event.target.value })),
  });

  async function submit(event) {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    setSubmitError('');

    try {
      const saved = await onSave(form);
      if (saved && !initial) setForm({ ...empty });
    } catch (error) {
      setSubmitError(error.message || 'Could not save this subscription.');
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={busy}>
      <label>
        Name
        <input {...field('name')} maxLength={60} />
      </label>
      <label>
        Amount (₹)
        <input
          {...field('amount')}
          type="number"
          min="0.01"
          max={MAX_SUBSCRIPTION_AMOUNT}
          step="0.01"
        />
      </label>
      <label>
        Billed
        <select {...field('cycle')}>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </label>
      <label>
        Next renewal
        <input {...field('nextRenewal')} type="date" />
      </label>
      <button disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Add subscription'}</button>
      {initial && (
        <button type="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      )}
      {busy && <span role="status">Saving subscription…</span>}
      {submitError && <p role="alert">{submitError}</p>}
    </form>
  );
}
