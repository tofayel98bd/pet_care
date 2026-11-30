import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onIdTokenChanged, signInWithPopup, signOut } from 'firebase/auth';
import { apiFetch, refreshSession, setAccessToken } from '../lib/api';
import type { ApiUser, AuthResponse } from '../lib/api';
import { auth, googleAuthProvider } from '../lib/firebase';

interface RegisterPayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
}

interface AuthContextValue {
  user: ApiUser | null;
  loading: boolean;
  login: (username: string, password: string, role?: string) => Promise<ApiUser>;
  loginWithGoogle: () => Promise<ApiUser>;
  register: (payload: RegisterPayload) => Promise<ApiUser>;
  claimAdmin: (password: string) => Promise<ApiUser>;
  logout: () => Promise<void>;
  dashboardPath: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function dashboardPathForRole(role?: ApiUser['role']): string {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'DOCTOR':
      return '/doctor';
    case 'RESCUE':
      return '/rescue';
    case 'EMPLOYEE':
      return '/admin';
    case 'CUSTOMER':
      return '/dashboard';
    default:
      return '/auth';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const unsubscribe = onIdTokenChanged(auth, async (fbUser) => {
      if (!active) return;
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          setAccessToken(idToken);
          const me = await apiFetch<{ user: ApiUser }>('/api/v1/auth/me', {
            skipAuthRefresh: true,
          });
          if (active) setUser(me.user);
        } catch {
          // Ignore if token sync fails; fallback to cookie session
        } finally {
          if (active) setLoading(false);
        }
        return;
      }

      // No active Firebase session; try silent cookie refresh for role accounts
      refreshSession()
        .then((res) => {
          if (active && res?.user) {
            setUser(res.user);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (username: string, password: string, role?: string) => {
    const data = await apiFetch<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, role }),
      skipAuthRefresh: true,
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await credential.user.getIdToken();
    setAccessToken(idToken);
    const me = await apiFetch<{ user: ApiUser }>('/api/v1/auth/me', {
      skipAuthRefresh: true,
    });
    setUser(me.user);
    return me.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const data = await apiFetch<AuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const claimAdmin = useCallback(async (password: string) => {
    const data = await apiFetch<AuthResponse>('/api/v1/auth/admin-claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
      skipAuthRefresh: true,
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore firebase signout error if not logged in via firebase
    }
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST', skipAuthRefresh: true });
    } catch {
      // ignore network error on logout
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithGoogle,
        register,
        claimAdmin,
        logout,
        dashboardPath: dashboardPathForRole(user?.role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
