import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthenticatedApp from '../AuthenticatedApp.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { request } from '../api.js';

vi.mock('../api.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, request: vi.fn(), api: vi.fn() };
});
vi.mock('../App.jsx', () => ({ default: () => <p>Private dashboard</p> }));

beforeEach(() => request.mockReset());
afterEach(cleanup);

function renderAuthenticatedApp() {
  return render(
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>,
  );
}

describe('authentication form', () => {
  it('signs in, shows the protected view, and clears the in-memory session on sign out', async () => {
    const user = userEvent.setup();
    request.mockResolvedValue({
      token: 'access-token',
      user: { id: 'user-1', name: 'Taylor', email: 'taylor@example.com' },
    });
    renderAuthenticatedApp();

    await user.type(screen.getByLabelText('Email'), 'taylor@example.com');
    await user.type(screen.getByLabelText('Password'), 'secure-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Private dashboard')).toBeTruthy();
    expect(request).toHaveBeenCalledWith('/auth/login', 'POST', {
      email: 'taylor@example.com',
      password: 'secure-password',
    });
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
  });

  it('supports registration and enters the protected view after success', async () => {
    const user = userEvent.setup();
    request.mockResolvedValue({
      token: 'access-token',
      user: { id: 'user-2', name: 'Taylor', email: 'taylor@example.com' },
    });
    renderAuthenticatedApp();
    await user.click(screen.getByRole('button', { name: 'Create an account' }));
    await user.type(screen.getByLabelText('Name'), 'Taylor');
    await user.type(screen.getByLabelText('Email'), 'taylor@example.com');
    await user.type(screen.getByLabelText('Password'), 'secure-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Private dashboard')).toBeTruthy();
    expect(request).toHaveBeenCalledWith('/auth/register', 'POST', {
      name: 'Taylor',
      email: 'taylor@example.com',
      password: 'secure-password',
    });
  });
});
