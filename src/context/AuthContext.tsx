import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { storageService, DEMO_ADMIN, DEMO_STUDENT } from '../services/storage';
import { useShopStore } from '../store/useShopStore';

const TOKEN_KEY = 'strem_auth_token';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStudent: boolean;
  signIn: (email: string, pass: string) => Promise<{ success: boolean; message?: string; redirectTo?: string }>;
  signUp: (name: string, email: string, pass: string) => Promise<{ success: boolean; message?: string; redirectTo?: string }>;
  signOut: () => void;
  refreshUser: () => void;
  hasCourseAccess: (courseId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    try {
      // 1. Detect and persist session token from OAuth redirect parameter if present
      if (typeof window !== 'undefined' && window.location.search) {
        const urlParams = new URLSearchParams(window.location.search);
        const incomingToken = urlParams.get('token') || urlParams.get('session_token');
        if (incomingToken) {
          localStorage.setItem(TOKEN_KEY, incomingToken);
          urlParams.delete('token');
          urlParams.delete('session_token');
          urlParams.delete('auth');
          const remainingQuery = urlParams.toString();
          const cleanUrl = window.location.pathname + (remainingQuery ? `?${remainingQuery}` : '') + window.location.hash;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      }

      let token = localStorage.getItem(TOKEN_KEY);

      // 2. Fetch authenticated session from server (supports both Bearer token & HTTP-only cookie)
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/auth/me', {
        headers,
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          if (data.token && !token) {
            localStorage.setItem(TOKEN_KEY, data.token);
          }
          setUser(data.user);
          if (Array.isArray(data.user.enrolledCourseIds)) {
            setEnrolledCourseIds(data.user.enrolledCourseIds);
          }
          useShopStore.getState().syncForUser(data.user.id);
          return;
        }
      }

      // If token is expired or unauthorized, check local fallback
      const offlineUser = storageService.getCurrentUser();
      if (offlineUser) {
        setUser(offlineUser);
        return;
      }

      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setEnrolledCourseIds([]);
      useShopStore.getState().clearActiveUser();
    } catch {
      const offlineUser = storageService.getCurrentUser();
      if (offlineUser) {
        setUser(offlineUser);
        return;
      }
      setUser(null);
      setEnrolledCourseIds([]);
      useShopStore.getState().clearActiveUser();
    }
  };

  useEffect(() => {
    useShopStore.getState().loadStoreConfig();
    fetchCurrentUser().finally(() => setLoading(false));
  }, []);

  const refreshUser = () => {
    fetchCurrentUser();
  };

  const signIn = async (email: string, pass: string) => {
    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password: pass })
      });

      const data = await res.json();
      if (res.ok && data.success && data.user) {
        if (data.token) {
          localStorage.setItem(TOKEN_KEY, data.token);
        }
        if (Array.isArray(data.user.enrolledCourseIds)) {
          setEnrolledCourseIds(data.user.enrolledCourseIds);
        }
        const hasPendingAction = Boolean(sessionStorage.getItem('strem_pending_shop_action'));
        if (hasPendingAction) {
          await useShopStore.getState().syncForUser(data.user.id);
        } else {
          void useShopStore.getState().syncForUser(data.user.id);
        }
        setUser(data.user);
        return {
          success: true,
          redirectTo: data.redirectTo || (data.user.role === 'ADMIN' ? '/admin/dashboard' : '/learn')
        };
      }

      return {
        success: false,
        message: data.error || 'Invalid email or password.'
      };
    } catch (err: any) {
      const localRes = storageService.signIn(email, pass);
      if (localRes.success && localRes.user) {
        setUser(localRes.user);
        localStorage.setItem(TOKEN_KEY, 'local_demo_token');
        return {
          success: true,
          redirectTo: localRes.user.role === 'admin' || localRes.user.role === 'ADMIN' ? '/admin/courses' : '/learn'
        };
      }
      return {
        success: false,
        message: 'Unable to connect to the authentication server. Please check your connection or try again.'
      };
    }
  };

  const signUp = async (name: string, email: string, pass: string) => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password: pass, confirmPassword: pass })
      });

      const data = await res.json();
      if (res.ok && data.success && data.user) {
        if (data.token) {
          localStorage.setItem(TOKEN_KEY, data.token);
        }
        setUser(data.user);
        await useShopStore.getState().syncForUser(data.user.id);
        return {
          success: true,
          redirectTo: data.redirectTo || '/learn'
        };
      }

      return {
        success: false,
        message: data.error || 'Could not complete registration'
      };
    } catch (err: any) {
      return {
        success: false,
        message: 'Unable to connect to the registration server. Please try again.'
      };
    }
  };

  const signOut = () => {
    const token = localStorage.getItem(TOKEN_KEY);
    fetch('/api/auth/signout', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    }).catch(() => {});

    localStorage.removeItem(TOKEN_KEY);
    storageService.signOut();
    useShopStore.getState().clearActiveUser();
    setUser(null);
    setEnrolledCourseIds([]);
  };

  const hasCourseAccess = (courseId: string): boolean => {
    if (!user) return false;
    if (user.role === 'ADMIN' || user.role === 'admin') return true;
    return enrolledCourseIds.includes(courseId) || storageService.isEnrolled(user.id, courseId);
  };

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'admin';
  const isStudent = user?.role === 'USER' || user?.role === 'student';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAdmin,
        isStudent,
        signIn,
        signUp,
        signOut,
        refreshUser,
        hasCourseAccess
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export { DEMO_ADMIN, DEMO_STUDENT };
