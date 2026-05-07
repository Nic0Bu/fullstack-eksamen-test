import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount, try to restore session using the refresh token cookie
  useEffect(() => {
    const restore = async () => {
      try {
        const data = await authApi.refresh();
        setAccessToken(data.accessToken);
        // Fetch user profile using the new token
        const res = await fetch(`/api/users/me-placeholder`, {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        });
        // We decode the token payload to get userId, then fetch the user
        const payload = JSON.parse(atob(data.accessToken.split('.')[1]));
        const userRes = await fetch(`/api/users/${payload.userId}`, {
          headers: { Authorization: `Bearer ${data.accessToken}` },
        });
        if (userRes.ok) {
          const { user: userData } = await userRes.json();
          setUser(userData);
        }
      } catch {
        // No valid session
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  // Refresh the access token every 14 minutes (access token lasts 15 min)
  useEffect(() => {
    if (!accessToken) return;
    const interval = setInterval(async () => {
      try {
        const data = await authApi.refresh();
        setAccessToken(data.accessToken);
      } catch {
        setUser(null);
        setAccessToken(null);
      }
    }, 14 * 60 * 1000);
    return () => clearInterval(interval);
  }, [accessToken]);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login(email, password);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout(accessToken);
    } catch {}
    setUser(null);
    setAccessToken(null);
  }, [accessToken]);

  const updateUserLocally = useCallback((updates) => {
    setUser((prev) => ({ ...prev, ...updates }));
  }, []);

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, login, logout, updateUserLocally }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
