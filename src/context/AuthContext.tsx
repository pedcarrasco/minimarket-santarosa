import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_USER: User = {
  id: 1,
  username: 'admin',
  name: 'Administrador',
  full_name: 'Administrador del Local',
  role: 'ADMINISTRADOR',
  created_at: new Date().toISOString()
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(() => {
    const saved = localStorage.getItem('pos_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return DEFAULT_USER;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('pos_token') || 'direct-access-token');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const res = await api.getMe();
        if (res.user) {
          setUser(res.user);
          localStorage.setItem('pos_user', JSON.stringify(res.user));
        }
      } catch (err) {
        // Continue with default user
        setUser(DEFAULT_USER);
      }
    };

    initAuth();
  }, []);

  const login = async (username: string, password: string) => {
    try {
      const res = await api.login({ username, password });
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('pos_token', res.token);
      localStorage.setItem('pos_user', JSON.stringify(res.user));
    } catch (e) {
      // Fallback
      setUser(DEFAULT_USER);
    }
  };

  const logout = () => {
    // Reset to default operator instead of locking the screen
    setUser(DEFAULT_USER);
    localStorage.removeItem('pos_token');
    localStorage.removeItem('pos_user');
  };

  const isAdmin = true;

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
