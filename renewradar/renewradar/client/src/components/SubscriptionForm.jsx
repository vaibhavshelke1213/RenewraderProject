import { useRef, useState } from 'react';
import { formatDateOnly } from '../utils/dateUtils.js';

const DEFAULT_REMINDER_TIME = '09:00';
const empty = {
  name: '',
  amount: '',
  cycle: 'monthly',
  nextRenewal: '',
  reminderDate: '',
  reminderTime: DEFAULT_REMINDER_TIME,
};
const MAX_SUBSCRIPTION_AMOUNT = 10_000_000;

function defaultReminderDate(renewalDate) {
  if (!renewalDate) return '';
  const date = new Date(`${renewalDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 2);
  return date.toISOString().slice(0, 10);
}

function reminderDateTimeInKolkata(reminderAt) {
  const date = new Date(reminderAt);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

function toReminderAt(date, time) {
  return new Date(`${date}T${time}:00+05:30`).toISOString();
}

function initialForm(initial) {
  if (!initial) return { ...empty };
  const nextRenewal = formatDateOnly(initial.nextRenewal);
  const defaultDate = defaultReminderDate(nextRenewal);
  const reminder = initial.reminderAt
    ? reminderDateTimeInKolkata(initial.reminderAt)
    : { date: defaultDate, time: DEFAULT_REMINDER_TIME };
  return {
    name: initial.name,
    amount: initial.amount,
    cycle: initial.cycle,
    nextRenewal,
    reminderDate: reminder.date,
    reminderTime: reminder.time,
  };
}

export default function SubscriptionForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(() => initialForm(initial));
  const [customReminder, setCustomReminder] = useState(() => {
    if (!initial?.reminderAt) return false;
    const date = defaultReminderDate(formatDateOnly(initial.nextRenewal));
    return initial.reminderAt !== toReminderAt(date, DEFAULT_REMINDER_TIME);
  });
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const submitLock = useRef(false);

  const field = (key) => ({
    value: form[key] ?? '',
    required: true,
    disabled: busy,
    onChange: (event) => {
      const value = event.target.value;
      setForm((current) => ({
        ...current,
        [key]: value,
        ...(key === 'nextRenewal' && !customReminder ? { reminderDate: defaultReminderDate(value) } : {}),
      }));
    },
  });

  async function submit(event) {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true);
    setSubmitError('');

    try {
      const { reminderDate, reminderTime, ...subscription } = form;
      const saved = await onSave({ ...subscription, reminderAt: toReminderAt(reminderDate, reminderTime) });
      if (saved && !initial) {
        setForm({ ...empty });
        setCustomReminder(false);
      }
    } catch (error) {
      setSubmitError(error.message || 'Could not save this subscription.');
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="subscription-form" onSubmit={submit} aria-busy={busy}>
      <label>
        <span>Name</span>
        <input {...field('name')} maxLength={60} placeholder="e.g. Netflix" />
      </label>
      <label>
        <span>Amount (₹)</span>
        <input
          {...field('amount')}
          type="number"
          min="0.01"
          max={MAX_SUBSCRIPTION_AMOUNT}
          step="0.01"
          placeholder="0.00"
        />
      </label>
      <label>
        <span>Billed</span>
        <select {...field('cycle')}>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </label>
      <label>
        <span>Next renewal</span>
        <input {...field('nextRenewal')} type="date" />
      </label>
      <label>
        <span>Reminder date</span>
        <input
          {...field('reminderDate')}
          type="date"
          onChange={(event) => {
            setCustomReminder(true);
            setForm((current) => ({ ...current, reminderDate: event.target.value }));
          }}
        />
      </label>
      <label>
        <span>Reminder time (Asia/Kolkata)</span>
        <input
          {...field('reminderTime')}
          type="time"
          step="900"
          onChange={(event) => {
            setCustomReminder(true);
            setForm((current) => ({ ...current, reminderTime: event.target.value }));
          }}
        />
      </label>
      <p className="subscription-form__hint">
        Defaults to two days before renewal at 9:00 AM. Change this schedule for this subscription only.
      </p>
      <button className="primary-button" disabled={busy}>
        {busy ? 'Saving…' : initial ? 'Save changes' : 'Add subscription'}
      </button>
      {initial && (
        <button className="secondary-button" type="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      )}
      {busy && <span role="status">Saving subscription…</span>}
      {submitError && <p role="alert">{submitError}</p>}
    </form>
  );
}
