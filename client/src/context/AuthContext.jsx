import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { getToken, saveToken } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [ready, setReady] = useState(false); // false while the saved login is checked
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (getToken()) {
      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user);
        setAiEnabled(data.aiEnabled);
        setError('');
      } catch (problem) {
        // Keep the login when only the connection failed.
        if ([401, 403].includes(problem.status)) saveToken('');
        else setError(problem.message);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(() => {
    saveToken('');
    setUser(null);
  }, []);

  // The API says that the login is not valid any more
  useEffect(() => {
    window.addEventListener('laplearn:logout', logout);
    return () => window.removeEventListener('laplearn:logout', logout);
  }, [logout]);

  const enter = useCallback(async (url, values) => {
    const { data } = await api.post(url, values);
    saveToken(data.token);
    setUser(data.user);
    await refresh();
    return data.user;
  }, [refresh]);

  const value = useMemo(
    () => ({ user, ready, error, aiEnabled, refresh, logout, login: (values) => enter('/auth/login', values), register: (values) => enter('/auth/register', values) }),
    [user, ready, error, aiEnabled, refresh, logout, enter]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
