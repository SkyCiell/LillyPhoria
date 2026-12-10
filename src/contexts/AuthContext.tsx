import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchCurrentProfile,
  loginWithPassword,
  logoutCurrentSession,
  registerStudentAccount,
  updateOwnProfile,
} from '../services/authService';
import { checkBackendHealth, getErrorMessage } from '../lib/api';
import type { Profile, UserRole } from '../types/database';

interface AuthContextValue {
  isConfigured: boolean;
  setupMessage: string | null;
  loading: boolean;
  profile: Profile | null;
  role: UserRole | null;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<Profile>;
  register: (params: {
    fullName: string;
    studentNumber?: string;
    email: string;
    password: string;
  }) => Promise<Profile>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (params: {
    fullName: string;
    studentNumber?: string;
  }) => Promise<Profile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isConfigured, setIsConfigured] = useState(true);
  const [setupMessage, setSetupMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setAuthError(null);

    const health = await checkBackendHealth();
    if (!health.ok) {
      setIsConfigured(false);
      setSetupMessage(health.message);
      setProfile(null);
      setLoading(false);
      return;
    }

    setIsConfigured(true);
    setSetupMessage(null);

    try {
      const current = await fetchCurrentProfile();
      setProfile(current);
    } catch (err) {
      setProfile(null);
      setAuthError(getErrorMessage(err, 'Failed to verify user session.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const signIn = useCallback(async (email: string, password: string) => {
    const loaded = await loginWithPassword(email, password);
    setProfile(loaded);
    setAuthError(null);
    return loaded;
  }, []);

  const register = useCallback(
    async (params: {
      fullName: string;
      studentNumber?: string;
      email: string;
      password: string;
    }) => {
      const loaded = await registerStudentAccount(params);
      setProfile(loaded);
      setAuthError(null);
      return loaded;
    },
    []
  );

  const signOut = useCallback(async () => {
    await logoutCurrentSession();
    setProfile(null);
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = await fetchCurrentProfile();
    setProfile(current);
  }, []);

  const updateProfile = useCallback(
    async (params: { fullName: string; studentNumber?: string }) => {
      if (!profile) {
        throw new Error('You must be signed in to update your profile.');
      }
      const updated = await updateOwnProfile(params);
      setProfile(updated);
      return updated;
    },
    [profile]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured,
      setupMessage,
      loading,
      profile,
      role: profile?.role ?? null,
      authError,
      signIn,
      register,
      signOut,
      refreshProfile,
      updateProfile,
    }),
    [
      isConfigured,
      setupMessage,
      loading,
      profile,
      authError,
      signIn,
      register,
      signOut,
      refreshProfile,
      updateProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
