import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

const TOKEN_KEY = 'resolvedesk_token';
const USER_KEY = 'resolvedesk_user';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    connectSocket(nextToken);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    disconnectSocket();
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authService.getMe();
        setUser(res.data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
        connectSocket(token);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [token, clearSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [clearSession]);

  const login = async (credentials, expectedRole = null) => {
    const normalizedExpected = expectedRole ? String(expectedRole).toLowerCase() : null;
    const res = normalizedExpected
      ? await authService.loginPortal(normalizedExpected, credentials)
      : await authService.login(credentials);

    const nextUser = res.data.user;
    if (normalizedExpected && String(nextUser?.role || '').toLowerCase() !== normalizedExpected) {
      clearSession();
      throw new Error(
        `This account is registered as "${nextUser?.role}" and cannot access the ${normalizedExpected} portal.`
      );
    }

    persistSession(res.data.token, nextUser);
    return nextUser;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const logout = () => {
    clearSession();
  };

  const refreshUser = async () => {
    const res = await authService.getMe();
    setUser(res.data.user);
    localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
    return res.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
