<<<<<<< HEAD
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
    [persistSession]
=======
import { useCallback, useState } from 'react';
import { loginRequest, registerRequest } from '../api/auth';
import { mockStore } from '../api/mockStore';
import { AuthContext } from './useAuth';

const USER_KEY = 'sunshare_user';
const TOKEN_KEY = 'sunshare_token';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [demoMode, setDemoMode] = useState(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    return !token || token.startsWith('demo-jwt-');
  });

  const persistSession = useCallback((token, nextUser, isDemo) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setDemoMode(Boolean(isDemo));
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { data, isDemo } = await loginRequest(email, password);
      persistSession(data.token, data.user, isDemo);
      return data.user;
    },
    [persistSession],
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  );

  const register = useCallback(
    async (payload) => {
<<<<<<< HEAD
      const res = await authApi.register(payload);
      persistSession(res.token, res.user);
      return res.user;
    },
    [persistSession]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    }),
    [token, user, loading, login, register, logout]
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
=======
      const { data, isDemo } = await registerRequest(payload);
      persistSession(data.token, data.user, isDemo);
      return data.user;
    },
    [persistSession],
  );

  const switchDemoUser = useCallback(
    (email) => {
      const data = mockStore.login(email);
      persistSession(data.token, data.user, true);
      return data.user;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, demoMode, login, register, switchDemoUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
}
