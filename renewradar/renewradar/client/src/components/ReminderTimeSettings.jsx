import { useState } from 'react';

const REMINDER_TIMES = Array.from({ length: 96 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, '0');
  const minute = String((index % 4) * 15).padStart(2, '0');
  const value = `${hour}:${minute}`;
  const label = new Date(`1970-01-01T${value}:00Z`).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  });
  return { value, label };
});

export default function ReminderTimeSettings({ reminderTime = '09:00', onSave }) {
  const [selectedTime, setSelectedTime] = useState(reminderTime);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await onSave(selectedTime);
      setMessage('Reminder time saved.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save your reminder time.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel reminder-settings" aria-labelledby="reminder-settings-title">
      <div className="panel__heading">
        <div className="panel__icon panel__icon--mint" aria-hidden="true">
          ◷
        </div>
        <div>
          <h2 id="reminder-settings-title">Email reminder time</h2>
          <p>Choose when your two-day renewal reminders arrive.</p>
        </div>
      </div>
      <form className="subscription-form" onSubmit={submit}>
        <label htmlFor="reminder-time">Send time (Asia/Kolkata)</label>
        <select
          id="reminder-time"
          value={selectedTime}
          onChange={(event) => {
            setSelectedTime(event.target.value);
            setMessage('');
          }}
          disabled={saving}
        >
          {REMINDER_TIMES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <p className="reminder-settings__note">
          Reminders are sent two days before renewal. Email delivery requires the server email settings to be
          configured.
        </p>
        <button className="primary-button" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save reminder time'}
        </button>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
