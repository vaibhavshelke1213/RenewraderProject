import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') await register({ name, email, password });
      else await login({ email, password });
    } catch (requestError) {
      setError(requestError.message || 'Could not authenticate.');
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    <main>
      <h1>RenewRadar</h1>
      <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
      <form onSubmit={submit} aria-busy={busy}>
        {mode === 'register' && (
          <label>
            Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              required
              disabled={busy}
              autoComplete="name"
            />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            required
            disabled={busy}
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={mode === 'register' ? 8 : undefined}
            maxLength={72}
            required
            disabled={busy}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
        <button disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        {busy && <span role="status">Signing in…</span>}
      </form>
      {error && <p role="alert">{error}</p>}
      {mode === 'login' ? (
        <p>
          New here? <button onClick={() => changeMode('register')}>Create an account</button>
        </p>
      ) : (
        <p>
          Already registered? <button onClick={() => changeMode('login')}>Sign in</button>
        </p>
      )}
    </main>
  );
}
