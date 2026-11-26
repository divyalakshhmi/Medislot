import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

interface User {
  admin_id: string;
  full_name: string;
  email: string;
  role: string;
  clinic?: {
    id: string;
    name: string;
    slug: string;
    status: string;
    onboarding_status: string;
    timezone: string;
    widget_key?: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, refreshToken: string, userData: any) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('medislot_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('medislot_access_token'));

  // If access token already exists in localStorage, user is already authenticated.
  // We avoid blocking the entire UI with a flash of "Authenticating...".
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    return !localStorage.getItem('medislot_access_token');
  });

  const refreshUser = async () => {
    const currentToken = localStorage.getItem('medislot_access_token');
    if (!currentToken) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      localStorage.setItem('medislot_user', JSON.stringify(res.data));
    } catch (err: any) {
      // If 401 occurred and refresh token failed, localStorage tokens will have been purged
      if (!localStorage.getItem('medislot_access_token')) {
        setUser(null);
        setToken(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const login = (accessToken: string, refreshToken: string, userData: any) => {
    localStorage.setItem('medislot_access_token', accessToken);
    localStorage.setItem('medislot_refresh_token', refreshToken);
    setToken(accessToken);
    setUser(userData);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    setIsLoading(false);
  };

  const logout = () => {
    localStorage.removeItem('medislot_access_token');
    localStorage.removeItem('medislot_refresh_token');
    localStorage.removeItem('medislot_user');
    setToken(null);
    setUser(null);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        login,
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
