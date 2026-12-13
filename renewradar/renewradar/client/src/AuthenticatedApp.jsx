import App from './App.jsx';
import AuthPage from './pages/AuthPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

export default function AuthenticatedApp() {
  const { token, user, logout } = useAuth();
  if (!token) return <AuthPage />;

  return (
    <div className="app-shell">
      <header className="session-bar">
        <a className="brand-lockup" href="/" aria-label="RenewRadar home">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span>
            renew<span>radar</span>
          </span>
        </a>
        <div className="session-actions">
          <span className="user-chip">
            <span className="user-avatar" aria-hidden="true">
              {user.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
            <span className="user-name">Hi, {user.name}</span>
          </span>
          <button className="sign-out-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
      <App />
    </div>
  );
}
