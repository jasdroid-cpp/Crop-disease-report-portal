
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { apiRequest, ApiError } from '@/lib/api';
import type { UserProfile } from '@/lib/reportTypes';

export interface AuthUser {
  id: string;
  email: string;
}

interface BackendUser {
  userId: number | string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  role: 'farmer' | 'user';
}

interface BackendAuthResponse {
  success?: boolean;
  message?: string;
  user?: BackendUser;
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
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    mobile: string,
    role: 'farmer' | 'user'
  ) => Promise<{ error: string | null }>;
  signInAsGuest: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  deleteAccount: (currentPassword: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapBackendUser(data: BackendAuthResponse): SessionPayload {
  if (!data.user) {
    throw new Error(data.message || 'Invalid authentication response.');
  }

  const backendUser = data.user;
  const userId = String(backendUser.userId);

  return {
    user: {
      id: userId,
      email: backendUser.email,
    },
    profile: {
      id: userId,
      full_name: backendUser.fullName,
      mobile_number: backendUser.mobileNumber ?? '',
      role: backendUser.role,
    },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Prevent older authentication requests from overwriting newer ones.
  const authRevision = useRef(0);

  const applySession = (data: SessionPayload | null) => {
    setUser(data?.user ?? null);
    setProfile(data?.profile ?? null);
  };

  // Refresh the current Java login session.
  const refreshProfile = async () => {
    const revision = ++authRevision.current;

    try {
      const data = await apiRequest<BackendAuthResponse>('/auth/me');

      if (revision === authRevision.current) {
        applySession(mapBackendUser(data));
      }
    } catch {
      if (revision === authRevision.current) {
        applySession(null);
      }
    }
  };

  // Restore an existing session when the application starts.
  useEffect(() => {
    let cancelled = false;
    const revision = authRevision.current;

    apiRequest<BackendAuthResponse>('/auth/me')
      .then((data) => {
        if (!cancelled && revision === authRevision.current) {
          applySession(mapBackendUser(data));
        }
      })
      .catch(() => {
        if (!cancelled && revision === authRevision.current) {
          applySession(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Login.
  const signIn = async (email: string, password: string) => {
    const revision = ++authRevision.current;

    try {
      const data = await apiRequest<BackendAuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const session = mapBackendUser(data);

      if (revision === authRevision.current) {
        applySession(session);
      }

      return { error: null };
    } catch (err) {
      return { error: friendlyAuthError(err) };
    }
  };

  // Register and then log in automatically.
  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    mobile: string,
    role: 'farmer' | 'user'
  ) => {
    const revision = ++authRevision.current;

    try {
      await apiRequest<BackendAuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          mobileNumber: mobile.trim(),
          password,
          role,
        }),
      });

      const loginData = await apiRequest<BackendAuthResponse>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const session = mapBackendUser(loginData);

      if (revision === authRevision.current) {
        applySession(session);
      }

      return { error: null };
    } catch (err) {
      return { error: friendlyAuthError(err) };
    }
  };

  // Guest access: create a temporary account so visitors can upload a
  // crop photo and delete their own reports without registering.
  const signInAsGuest = async () => {
    const revision = ++authRevision.current;

    try {
      const data = await apiRequest<BackendAuthResponse>('/auth/guest', {
        method: 'POST',
      });

      const session = mapBackendUser(data);

      if (revision === authRevision.current) {
        applySession(session);
      }

      return { error: null };
    } catch (err) {
      return { error: friendlyAuthError(err) };
    }
  };

  // Logout.
  //
  // The login page is opened with a full page load on purpose:
  // 1. The session is gone, so every page state tied to the old user is
  //    thrown away at once.
  // 2. The old page is never re-rendered after logout. The translation
  //    widget changes the page outside React, and a re-render of that
  //    changed page could break it (the blank page some users saw).
  const signOut = async () => {
    ++authRevision.current;

    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      });
    } catch {
      // Continue to the login page even if the logout request fails.
    }

    window.location.assign('/login');
  };

  // Permanently delete the logged-in account and everything saved with it.
  const deleteAccount = async (currentPassword: string) => {
    const revision = ++authRevision.current;

    try {
      await apiRequest('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ currentPassword }),
      });

      if (revision === authRevision.current) {
        applySession(null);
      }

      return { error: null };
    } catch (err) {
      return {
        error:
          err instanceof Error
            ? err.message
            : 'Could not delete your account.',
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        refreshProfile,
        signIn,
        signUp,
        signInAsGuest,
        signOut,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function friendlyAuthError(err: unknown): string {
  if (!(err instanceof ApiError)) {
    return err instanceof Error
      ? err.message
      : 'Something went wrong. Please try again.';
  }

  const lowerMessage = err.message.toLowerCase();

  if (
    err.status === 401 ||
    lowerMessage.includes('invalid email or password')
  ) {
    return 'Incorrect email or password. Please try again.';
  }

  if (
    err.status === 409 ||
    err.message.toLowerCase().includes('already exists')
  ) {
    return 'An account with this email already exists. Try logging in instead.';
  }

  if (err.status === 429) {
    return 'Too many attempts. Please wait a moment.';
  }

  const message = err.message.toLowerCase();

  if (message.includes('password')) {
    return 'Password must be at least 8 characters.';
  }

  if (message.includes('email')) {
    return 'Please enter a valid email address.';
  }

  return err.message;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return ctx;
}
