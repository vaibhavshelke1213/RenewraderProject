import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App.jsx';
import { api } from './api.js';
import { useAuth } from './context/AuthContext.jsx';
import { getTodayDateString, parseDateOnly } from './utils/dateUtils.js';

vi.mock('./api.js', () => ({ api: vi.fn() }));
vi.mock('./context/AuthContext.jsx', () => ({ useAuth: vi.fn(() => ({ token: 'test-token' })) }));

const today = getTodayDateString();
const subscription = {
  _id: 'sub-1',
  name: 'Music',
  amount: 1200,
  cycle: 'yearly',
  nextRenewal: `${today}T00:00:00.000Z`,
};
const emptyResult = { items: [], monthlyTotal: 0 };

function addDays(date, days) {
  const result = parseDateOnly(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

beforeEach(() => {
  api.mockReset();
  useAuth.mockReturnValue({ token: 'test-token' });
  vi.stubGlobal('confirm', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('RenewRadar application', () => {
  it('saves the account reminder time selected in Asia/Kolkata', async () => {
    const user = userEvent.setup();
    const updateReminderTime = vi.fn().mockResolvedValue({ reminderTime: '10:15' });
    useAuth.mockReturnValue({
      token: 'test-token',
      user: { reminderTime: '09:00' },
      updateReminderTime,
    });
    api.mockResolvedValueOnce(emptyResult);
    render(<App />);

    await screen.findByText('No subscriptions yet. Add your first one above.');
    await user.selectOptions(screen.getByLabelText('Send time (Asia/Kolkata)'), '10:15');
    await user.click(screen.getByRole('button', { name: 'Save reminder time' }));

    expect((await screen.findByRole('status')).textContent).toBe('Reminder time saved.');
    expect(updateReminderTime).toHaveBeenCalledWith('10:15');
  });

  it('shows loading before rendering the list and dashboard total', async () => {
    let resolveList;
    api.mockReturnValueOnce(new Promise((resolve) => (resolveList = resolve)));
    render(<App />);

    expect(screen.getByRole('status').textContent).toContain('Loading subscriptions');
    resolveList({ items: [subscription], monthlyTotal: 100 });

    expect(await screen.findByText('Music')).toBeTruthy();
    expect(screen.getByText(/100\.00/)).toBeTruthy();
    expect(screen.getByText('Renews today')).toBeTruthy();
  });

  it('renders the empty state when there are no subscriptions', async () => {
    api.mockResolvedValueOnce(emptyResult);
    render(<App />);
    expect(await screen.findByText('No subscriptions yet. Add your first one above.')).toBeTruthy();
  });

  it('creates a subscription, displays the updated total, and clears the form', async () => {
    const user = userEvent.setup();
    const created = { ...subscription, name: 'Cloud Storage', amount: 9, cycle: 'monthly' };
    let getCount = 0;
    api.mockImplementation((_path, method) => {
      if (method === 'POST') return Promise.resolve(created);
      getCount += 1;
      return Promise.resolve(getCount === 1 ? emptyResult : { items: [created], monthlyTotal: 9 });
    });
    render(<App />);
    await screen.findByText('No subscriptions yet. Add your first one above.');

    await user.type(screen.getByLabelText('Name'), 'Cloud Storage');
    await user.type(screen.getByLabelText('Amount (₹)'), '9');
    fireEvent.change(screen.getByLabelText('Next renewal'), { target: { value: addDays(today, 1) } });
    await user.click(screen.getByRole('button', { name: 'Add subscription' }));

    expect(await screen.findByText('Cloud Storage')).toBeTruthy();
    expect(screen.getByText(/per month/).parentElement.textContent).toContain('₹9.00');
    expect(screen.getByLabelText('Name').value).toBe('');
    expect(api).toHaveBeenCalledWith(
      '',
      'POST',
      { name: 'Cloud Storage', amount: 9, cycle: 'monthly', nextRenewal: addDays(today, 1) },
      { token: 'test-token' },
    );
  });

  it('uses browser form validation to reject missing required fields', async () => {
    api.mockResolvedValueOnce(emptyResult);
    render(<App />);
    await screen.findByText('No subscriptions yet. Add your first one above.');
    const name = screen.getByLabelText('Name');

    expect(name.required).toBe(true);
    expect(name.checkValidity()).toBe(false);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('edits an existing subscription and keeps the returned list state', async () => {
    const user = userEvent.setup();
    const updated = { ...subscription, name: 'Music Plus', amount: 1500 };
    let getCount = 0;
    api.mockImplementation((_path, method) => {
      if (method === 'PUT') return Promise.resolve(updated);
      getCount += 1;
      return Promise.resolve(
        getCount === 1
          ? { items: [subscription], monthlyTotal: 100 }
          : { items: [updated], monthlyTotal: 125 },
      );
    });
    render(<App />);
    await screen.findByText('Music');
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.clear(screen.getByLabelText('Amount (₹)'));
    await user.type(screen.getByLabelText('Amount (₹)'), '1500');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Music Plus')).toBeTruthy();
    expect(api).toHaveBeenCalledWith(
      '/sub-1',
      'PUT',
      { name: 'Music', amount: 1500, cycle: 'yearly', nextRenewal: today },
      { token: 'test-token' },
    );
  });

  it('confirms deletion, handles cancellation, and removes successful deletes', async () => {
    const user = userEvent.setup();
    let getCount = 0;
    api.mockImplementation((_path, method) => {
      if (method === 'DELETE') return Promise.resolve(null);
      getCount += 1;
      return Promise.resolve(getCount === 1 ? { items: [subscription], monthlyTotal: 100 } : emptyResult);
    });
    render(<App />);
    const card = await screen.findByText('Music');
    const listItem = card.closest('li');
    vi.mocked(confirm).mockReturnValueOnce(false).mockReturnValueOnce(true);

    await user.click(within(listItem).getByRole('button', { name: 'Delete' }));
    expect(api).toHaveBeenCalledTimes(1);
    await user.click(within(listItem).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No subscriptions yet. Add your first one above.')).toBeTruthy();
    expect(api).toHaveBeenCalledWith('/sub-1', 'DELETE', undefined, { token: 'test-token' });
  });

  it('shows request errors and clears busy state after a failed mutation', async () => {
    const user = userEvent.setup();
    api.mockResolvedValueOnce(emptyResult);
    api.mockRejectedValueOnce(new Error('Server unavailable'));
    render(<App />);
    await screen.findByText('No subscriptions yet. Add your first one above.');
    await user.type(screen.getByLabelText('Name'), 'New service');
    await user.type(screen.getByLabelText('Amount (₹)'), '5');
    fireEvent.change(screen.getByLabelText('Next renewal'), { target: { value: today } });
    await user.click(screen.getByRole('button', { name: 'Add subscription' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Server unavailable');
    expect(screen.getByRole('button', { name: 'Add subscription' }).disabled).toBe(false);
  });

  it('prevents duplicate submissions while a create request is in flight', async () => {
    const user = userEvent.setup();
    let resolveCreate;
    api.mockImplementation((_path, method) => {
      if (method === 'POST') return new Promise((resolve) => (resolveCreate = resolve));
      return Promise.resolve(emptyResult);
    });
    render(<App />);
    await screen.findByText('No subscriptions yet. Add your first one above.');
    await user.type(screen.getByLabelText('Name'), 'One-time');
    await user.type(screen.getByLabelText('Amount (₹)'), '5');
    fireEvent.change(screen.getByLabelText('Next renewal'), { target: { value: today } });

    const submit = screen.getByRole('button', { name: 'Add subscription' });
    await user.click(submit);
    await user.click(submit);
    expect(api.mock.calls.filter(([, method]) => method === 'POST')).toHaveLength(1);

    resolveCreate({ ...subscription, name: 'One-time', amount: 5 });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Add subscription' }).disabled).toBe(false),
    );
  });

  it('ignores stale requests under React StrictMode', async () => {
    const requests = [];
    api.mockImplementation(
      (_path, _method, _body, { signal } = {}) =>
        new Promise((resolve) => {
          requests.push({ resolve, signal });
        }),
    );
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[0].signal.aborted).toBe(true);
    requests[1].resolve({ items: [{ ...subscription, name: 'Current response' }], monthlyTotal: 100 });
    expect(await screen.findByText('Current response')).toBeTruthy();
    requests[0].resolve({ items: [{ ...subscription, name: 'Stale response' }], monthlyTotal: 200 });
    await waitFor(() => expect(screen.queryByText('Stale response')).toBeNull());
  });
});
