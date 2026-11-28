import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'operator' | 'viewer';
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// The API returns an accessToken (JSON) on login and expects "Authorization: Bearer".
// Stored in sessionStorage (cleared when the tab closes) so it survives F5.
const TOKEN_KEY = 'wolf.admin.accessToken';
const readToken = (): string | null => {
  try { return sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
};
const writeToken = (value: string | null) => {
  try {
    if (value) sessionStorage.setItem(TOKEN_KEY, value);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch { /* storage may be disabled */ }
};
let accessToken: string | null = readToken();

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url: string = error?.config?.url || '';
    if (error?.response?.status === 401 && !url.includes('/auth/login')) {
      accessToken = null;
      writeToken(null);
      window.dispatchEvent(new Event('wolf:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    if (!accessToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/admin/auth/me');
      setUser(res.data.user ?? res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const onUnauthorized = () => setUser(null);
    window.addEventListener('wolf:unauthorized', onUnauthorized);
    return () => window.removeEventListener('wolf:unauthorized', onUnauthorized);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/admin/auth/login', { email, password });
    if (res.data.mfaRequired) {
      throw new Error('MFA_REQUIRED');
    }
    accessToken = res.data.accessToken || null;
    writeToken(accessToken);
    if (res.data.user) setUser(res.data.user);
    else await refresh();
  };

  const logout = async () => {
    try {
      await api.post('/admin/auth/logout');
    } catch { /* leave even if the API refuses */ }
    accessToken = null;
    writeToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}

export { api };