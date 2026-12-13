import App from './App.jsx';
import AuthPage from './pages/AuthPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

export default function AuthenticatedApp() {
  const { token, user, logout } = useAuth();
  if (!token) return <AuthPage />;

  return (
    <>
      <header className="session-bar">
        <span>Signed in as {user.name}</span>
        <button onClick={logout}>Sign out</button>
      </header>
      <App />
    </>
  );
}
