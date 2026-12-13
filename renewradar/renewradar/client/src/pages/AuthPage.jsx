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
    <main className="auth-page">
      <section className="auth-story" aria-label="RenewRadar overview">
        <a className="brand-lockup brand-lockup--light" href="/" aria-label="RenewRadar">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span>
            renew<span>radar</span>
          </span>
        </a>
        <div className="auth-story__copy">
          <p className="auth-story__eyebrow">A LITTLE MORE CLARITY</p>
          <h1>
            Subscriptions,
            <br />
            under control.
          </h1>
          <p>One calm place to see what’s renewing, what it costs, and what needs your attention.</p>
        </div>
        <div className="auth-preview" aria-label="Example monthly overview">
          <div className="auth-preview__top">
            <span className="auth-preview__dot" aria-hidden="true">
              ✦
            </span>
            <span>MONTHLY OVERVIEW</span>
            <span className="auth-preview__trend">↗</span>
          </div>
          <strong>
            ₹2,480<span>.00</span>
          </strong>
          <span className="auth-preview__caption">across your subscriptions</span>
          <div className="auth-preview__bars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="auth-preview__footer">
            <span>STEADY AND TRACKED</span>
            <span>12 services</span>
          </div>
        </div>
        <span className="auth-story__orb auth-story__orb--one" aria-hidden="true" />
        <span className="auth-story__orb auth-story__orb--two" aria-hidden="true" />
      </section>
      <section className="auth-panel">
        <div className="auth-panel__inner">
          <p className="eyebrow">WELCOME {mode === 'login' ? 'BACK' : 'ABOARD'}</p>
          <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
          <p className="auth-panel__intro">
            {mode === 'login'
              ? 'Pick up right where you left off.'
              : 'Start building a clearer view of your bills.'}
          </p>
          <form className="auth-form" onSubmit={submit} aria-busy={busy}>
            {mode === 'register' && (
              <label>
                <span>Name</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  required
                  disabled={busy}
                  autoComplete="name"
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                required
                disabled={busy}
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={mode === 'register' ? 8 : undefined}
                maxLength={72}
                required
                disabled={busy}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Enter your password"
              />
            </label>
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button className="auth-submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!busy && <span aria-hidden="true">→</span>}
            </button>
            {busy && (
              <span role="status" className="auth-loading">
                Signing in…
              </span>
            )}
          </form>
          {mode === 'login' ? (
            <p className="auth-switch">
              New to RenewRadar?{' '}
              <button type="button" onClick={() => changeMode('register')}>
                Create an account
              </button>
            </p>
          ) : (
            <p className="auth-switch">
              Already have an account?{' '}
              <button type="button" onClick={() => changeMode('login')}>
                Sign in
              </button>
            </p>
          )}
          <p className="auth-assurance">
            <span aria-hidden="true">✓</span> Your subscriptions stay private to your account.
          </p>
        </div>
      </section>
    </main>
  );
}
