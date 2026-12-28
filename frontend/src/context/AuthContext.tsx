import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStorage } from '../lib/api';
import { User, UserRole } from '../types';

interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: Exclude<UserRole, 'ADMIN'>;
  sportId?: string;
  position?: string;
  specialization?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {
    throw new Error('AuthProvider missing');
  },
  register: async () => {
    throw new Error('AuthProvider missing');
  },
  logout: async () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getAccess();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    const { user: loggedIn, accessToken, refreshToken } = res.data.data;
    tokenStorage.set(accessToken, refreshToken);
    setUser(loggedIn);
    return loggedIn;
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    const res = await api.post('/auth/register', payload);
    const { user: created, accessToken, refreshToken } = res.data.data;
    tokenStorage.set(accessToken, refreshToken);
    setUser(created);
    return created;
  };

  const logout = async () => {
    const refreshToken = tokenStorage.getRefresh();
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
      // Ignore network error on sign out
    }
    tokenStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
