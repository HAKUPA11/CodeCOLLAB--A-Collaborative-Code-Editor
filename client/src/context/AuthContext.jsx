import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('synthex_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth state from localStorage or sessionStorage
  const initializeAuth = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const savedToken = localStorage.getItem('synthex_token');
    const savedRegisteredUser = localStorage.getItem('synthex_user');
    const savedGuestUser = sessionStorage.getItem('synthex_guest_user');

    if (savedToken) {
      try {
        const response = await api.get('/api/auth/me');
        if (response.data.success && response.data.user) {
          setUser(response.data.user);
          localStorage.setItem('synthex_user', JSON.stringify(response.data.user));
          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.warn('[Auth] Stored token invalid or expired. Purging session.');
        localStorage.removeItem('synthex_token');
        localStorage.removeItem('synthex_user');
        setToken(null);
      }
    } else if (savedRegisteredUser) {
      localStorage.removeItem('synthex_user');
    }

    // Check if there is an active guest session
    if (savedGuestUser) {
      try {
        const parsedGuest = JSON.parse(savedGuestUser);
        setUser(parsedGuest);
        setIsLoading(false);
        return;
      } catch (e) {
        sessionStorage.removeItem('synthex_guest_user');
      }
    }

    setUser(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Login handler
  const login = async (email, password) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token: receivedToken, user: receivedUser } = response.data;

      localStorage.setItem('synthex_token', receivedToken);
      localStorage.setItem('synthex_user', JSON.stringify(receivedUser));
      sessionStorage.removeItem('synthex_guest_user');

      setToken(receivedToken);
      setUser(receivedUser);
      setIsLoading(false);
      return { success: true, user: receivedUser };
    } catch (err) {
      setIsLoading(false);
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Register handler
  const register = async (name, email, password) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.post('/api/auth/register', { name, email, password });
      const { token: receivedToken, user: receivedUser } = response.data;

      localStorage.setItem('synthex_token', receivedToken);
      localStorage.setItem('synthex_user', JSON.stringify(receivedUser));
      sessionStorage.removeItem('synthex_guest_user');

      setToken(receivedToken);
      setUser(receivedUser);
      setIsLoading(false);
      return { success: true, user: receivedUser };
    } catch (err) {
      setIsLoading(false);
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Continue as Guest handler
  const loginAsGuest = async (customName = '') => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.post('/api/auth/guest', { name: customName });
      const { user: guestProfile } = response.data;

      // Clean out any registered user token
      localStorage.removeItem('synthex_token');
      localStorage.removeItem('synthex_user');
      setToken(null);

      // Save guest profile in sessionStorage
      sessionStorage.setItem('synthex_guest_user', JSON.stringify(guestProfile));
      setUser(guestProfile);
      setIsLoading(false);
      return { success: true, user: guestProfile };
    } catch (err) {
      // Offline fallback for guest if backend is momentarily unreachable
      const fallbackGuest = {
        _id: `guest_${Math.random().toString(36).substring(2, 9)}`,
        name: customName.trim() || `Coder-${Math.floor(1000 + Math.random() * 9000)}`,
        avatarColor: '#10b981',
        isGuest: true
      };
      sessionStorage.setItem('synthex_guest_user', JSON.stringify(fallbackGuest));
      setUser(fallbackGuest);
      setIsLoading(false);
      return { success: true, user: fallbackGuest };
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('synthex_token');
    localStorage.removeItem('synthex_user');
    sessionStorage.removeItem('synthex_guest_user');
    setToken(null);
    setUser(null);
    setError(null);
  };

  const value = {
    user,
    token,
    isAuthenticated: !!user,
    isGuest: !!user?.isGuest,
    isLoading,
    error,
    login,
    register,
    loginAsGuest,
    logout,
    clearError: () => setError(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
