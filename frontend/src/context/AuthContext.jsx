import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const saved = JSON.parse(localStorage.getItem('swiftparcel-session') || 'null');
    if (saved?.token && saved?.customer) {
      return { customer: saved.customer, token: saved.token, role: saved.customer.role };
    }
  } catch {
    localStorage.removeItem('swiftparcel-session');
  }
  return { customer: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const login = useCallback(({ customer, token }) => {
    const nextSession = { customer, token, role: customer.role };
    localStorage.setItem('swiftparcel-session', JSON.stringify({ customer, token }));
    setSession(nextSession);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('swiftparcel-session');
    setSession({ customer: null, token: null, role: null });
  }, []);

  const value = useMemo(() => ({ ...session, login, logout }), [session, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
