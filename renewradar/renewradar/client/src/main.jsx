import { createRoot } from 'react-dom/client';
import AuthenticatedApp from './AuthenticatedApp.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles.css';
createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <AuthenticatedApp />
  </AuthProvider>,
);
