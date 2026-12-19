import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('sunshare:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sunshare:unauthorized', onUnauthorized);
  }, [logout]);

  useEffect(() => {
    let active = true;
    if (!token) {
      return undefined;
    }
    authApi
      .me()
      .then((me) => {
        if (active) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(me));
          setUser(me);
        }
      })
      .catch(() => {
        if (active) {
          logout();
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      persistSession(res.token, res.user);
      return res.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (payload) => {
      const res = await authApi.register(payload);
      persistSession(res.token, res.user);
      return res.user;
    },
    [persistSession],
  );

  const refreshUser = useCallback(async () => {
    if (!token) return null;
    try {
      const me = await authApi.me();
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(me));
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      refreshUser,
      hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    }),
    [token, user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
