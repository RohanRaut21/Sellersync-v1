import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('sellersync_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('sellersync_token') || null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'signup'
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  // Validate token on initial mount
  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const profile = await api.getProfile();
          setUser(profile);
          localStorage.setItem('sellersync_user', JSON.stringify(profile));
        } catch (error) {
          console.warn('[AuthContext] Session expired, logging out:', error.message);
          logout();
        }
      }
    };

    checkAuth();
  }, [token]);

  const openAuthModal = (mode = 'login') => {
    setAuthModalMode(mode);
    setAuthError(null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthError(null);
  };

  const login = async (email, password) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await api.login(email, password);
      setToken(data.token);
      setUser(data);
      localStorage.setItem('sellersync_token', data.token);
      localStorage.setItem('sellersync_user', JSON.stringify(data));
      setIsLoading(false);
      closeAuthModal();
      return data;
    } catch (error) {
      setIsLoading(false);
      setAuthError(error.message);
      throw error;
    }
  };

  const register = async (userData) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await api.register(userData);
      setToken(data.token);
      setUser(data);
      localStorage.setItem('sellersync_token', data.token);
      localStorage.setItem('sellersync_user', JSON.stringify(data));
      setIsLoading(false);
      closeAuthModal();
      return data;
    } catch (error) {
      setIsLoading(false);
      setAuthError(error.message);
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('sellersync_token');
    localStorage.removeItem('sellersync_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        openAuthModal,
        closeAuthModal,
        isLoading,
        authError,
        setAuthError,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
