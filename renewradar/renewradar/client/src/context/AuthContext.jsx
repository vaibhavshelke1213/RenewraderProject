import { createContext, useContext, useState } from 'react';
import { request } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);

  async function login(credentials) {
    const result = await request('/auth/login', 'POST', credentials);
    setSession(result);
  }

  async function register(details) {
    const result = await request('/auth/register', 'POST', details);
    setSession(result);
  }

  function logout() {
    setSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
