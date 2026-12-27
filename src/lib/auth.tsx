import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { apiRequest, type AuthResponse, type AuthUser } from './api';

const STORAGE_KEY = 'floodintel_token';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  setToken: (t: string | null) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clear: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function readToken() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(readToken);
  const [user, setUser] = useState<AuthUser | null>(null);

  const setToken = useCallback((t: string | null) => {
    setTokenState(t);
    if (!t) setUser(null);
    try {
      if (t) localStorage.setItem(STORAGE_KEY, t);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable: keep in memory only */
    }
  }, []);

  const clear = useCallback(() => setToken(null), [setToken]);

  useEffect(() => {
    if (!token || user) return;
    let cancelled = false;
    apiRequest<{ user: AuthUser }>('/me', {}, token)
      .then((result) => {
        if (!cancelled) setUser(result.user);
      })
      .catch(() => {
        if (!cancelled) clear();
      });
    return () => {
      cancelled = true;
    };
  }, [token, user, clear]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await apiRequest<AuthResponse>('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(result.user);
      setToken(result.token);
    },
    [setToken],
  );

  const logout = useCallback(async () => {
    try {
      if (token) await apiRequest('/logout', { method: 'POST' }, token);
    } catch {
      /* sign out locally even if the API is unavailable */
    } finally {
      clear();
      window.history.replaceState(null, '', '/');
    }
  }, [token, clear]);

  const loading = Boolean(token) && !user;

  const value = useMemo(
    () => ({ token, user, loading, setToken, login, logout, clear }),
    [token, user, loading, setToken, login, logout, clear],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}