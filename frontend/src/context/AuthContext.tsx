import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, ApiError } from '@/lib/api';
import type { UserProfile } from '@/lib/reportTypes';

export interface AuthUser {
  id: string;
  email: string;
}

interface SessionPayload {
  user: AuthUser;
  profile: UserProfile | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    mobile: string,
    role: 'farmer' | 'expert'
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const applySession = (data: SessionPayload | null) => {
    setUser(data?.user ?? null);
    setProfile(data?.profile ?? null);
  };

  const refreshProfile = async () => {
    try {
      const data = await apiRequest<SessionPayload>('/auth/me');
      applySession(data);
    } catch {
      applySession(null);
    }
  };

  useEffect(() => {
    let cancelled = false;

    apiRequest<SessionPayload>('/auth/me')
      .then((data) => { if (!cancelled) applySession(data); })
      .catch(() => { if (!cancelled) applySession(null); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const data = await apiRequest<SessionPayload>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      applySession(data);
      return { error: null };
    } catch (err) {
      return { error: friendlyAuthError(err) };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    mobile: string,
    role: 'farmer' | 'expert'
  ) => {
    try {
      const data = await apiRequest<SessionPayload>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          mobile_number: mobile.trim(),
          role,
        }),
      });
      if (data?.user) applySession(data);
      else await refreshProfile();
      return { error: null };
    } catch (err) {
      return { error: friendlyAuthError(err) };
    }
  };

  const signOut = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Clearing local state matters more than the logout response.
    }
    applySession(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

function friendlyAuthError(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  }
  if (err.status === 401) return 'Incorrect email or password. Please try again.';
  if (err.status === 409) return 'An account with this email already exists. Try logging in instead.';
  if (err.status === 429) return 'Too many attempts. Please wait a moment and try again.';

  const m = err.message.toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid credentials') || m.includes('bad credentials')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (m.includes('already registered') || m.includes('already exists')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (m.includes('password')) return 'Password must be at least 6 characters.';
  if (m.includes('email')) return 'Please enter a valid email address.';
  return err.message;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
