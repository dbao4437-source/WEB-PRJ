import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { request } from '../api/client.js';

function normalizeUser(raw) {
  if (!raw) return null;
  const name = raw.name || raw.fullName || '';
  const tutorId = raw.tutorId || raw.tutorProfileId || null;
  return {
    id: String(raw.id || raw._id || ''),
    name,
    fullName: raw.fullName || name,
    email: raw.email || raw.loginEmail || '',
    role: raw.role || '',
    avatar: raw.avatar || '',
    tutorId: raw.role === 'tutor' && tutorId ? String(tutorId) : null,
  };
}

function readStoredSession() {
  const token = localStorage.getItem('token');
  if (!token) return { token: null, user: null };

  try {
    const parsed = JSON.parse(localStorage.getItem('user') || 'null');
    if (parsed && parsed.role) {
      return { token, user: normalizeUser(parsed) };
    }
  } catch {
    // Ignore malformed user JSON and fall back to legacy keys.
  }

  const role = localStorage.getItem('role') || '';
  if (!role) return { token, user: null };

  return {
    token,
    user: normalizeUser({
      id: localStorage.getItem('userId') || '',
      fullName: localStorage.getItem('userName') || '',
      email: localStorage.getItem('userEmail') || '',
      role,
    }),
  };
}

/** @type {import('react').Context<{user: {id:string,name:string,fullName?:string,email?:string,role:string,tutorId:string|null,avatar?:string}|null, token:string|null, setSession:(nextToken:string,rawUser:object)=>object|null, syncFromStorage:()=>{token:string|null,user:object|null}, logout:()=>void, updateUser:(partial:object)=>void}|null>} */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const initial = readStoredSession();
  const [user, setUser] = useState(initial.user);
  const [token, setToken] = useState(initial.token);
  const [hydrated, setHydrated] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    setUser(null);
    setToken(null);
    setHydrated(false);
  }, []);

  const setSession = useCallback((nextToken, rawUser) => {
    const normalized = normalizeUser(rawUser);
    if (nextToken) {
      localStorage.setItem('token', nextToken);
      setToken(nextToken);
    }
    if (normalized) {
      localStorage.setItem('user', JSON.stringify(normalized));
      localStorage.setItem('role', normalized.role);
      localStorage.setItem('userId', normalized.id);
      localStorage.setItem('userName', normalized.fullName || normalized.name);
      localStorage.setItem('userEmail', normalized.email || '');
      setUser(normalized);
    }
    return normalized;
  }, []);

  const syncFromStorage = useCallback(() => {
    const stored = readStoredSession();
    setToken(stored.token);
    setUser(stored.user);
    return stored;
  }, []);

  useEffect(() => {
    const unauthorized = () => logout();
    const onStorage = () => syncFromStorage();
    window.addEventListener('auth:unauthorized', unauthorized);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('auth:unauthorized', unauthorized);
      window.removeEventListener('storage', onStorage);
    };
  }, [logout, syncFromStorage]);

  useEffect(() => {
    const activeToken = token || localStorage.getItem('token');
    if (!activeToken || hydrated) return;
    let active = true;
    request('/auth/profile')
      .then((result) => {
        if (!active) return;
        const profile = result?.data || result;
        if (profile && (profile._id || profile.id || profile.role)) {
          setSession(activeToken, profile);
          setHydrated(true);
        }
      })
      .catch(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [token, hydrated, setSession]);

  const updateUser = useCallback((partial) => {
    setUser((current) => {
      const base = current || readStoredSession().user;
      if (!base) return current;
      const next = normalizeUser({ ...base, ...partial });
      localStorage.setItem('user', JSON.stringify(next));
      if (next.fullName || next.name) {
        localStorage.setItem('userName', next.fullName || next.name);
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ user, token, setSession, syncFromStorage, logout, updateUser }),
    [user, token, setSession, syncFromStorage, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth phải được dùng trong AuthProvider');
  return value;
}
