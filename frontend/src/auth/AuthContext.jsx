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
  );

  const register = useCallback(
    async (payload) => {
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
}
