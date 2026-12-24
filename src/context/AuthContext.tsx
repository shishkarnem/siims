import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { DailyUsageSummary, IntegrationStatus, UserProfile } from '../types/auth';
import { authApi } from '../services/authApi';
import { setAuthToken } from '../services/apiClient';

const REF_STORAGE_KEY = 'siims_pending_ref_uid';

function captureReferralUidFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('ref') || '').trim();
    if (/^\d{11}$/.test(ref)) {
      window.localStorage.setItem(REF_STORAGE_KEY, ref);
      return ref;
    }
    return window.localStorage.getItem(REF_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function getSavedReferralUid(): string {
  try {
    return window.localStorage.getItem(REF_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

interface AuthContextValue {
  user: UserProfile | null;
  dailyUsage: DailyUsageSummary | null;
  integrations: IntegrationStatus;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (displayName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (payload: { displayName?: string; avatarUrl?: string }) => Promise<void>;
  syncEconomy: (balanceIirki?: number, dailyUsage?: DailyUsageSummary) => void;
  refreshIntegrations: () => Promise<void>;
}

const defaultIntegrations: IntegrationStatus = {
  postgresConfigured: false,
  protalkAiConfigured: false,
  protalkVisionConfigured: false,
  protalkImageConfigured: false,
  smtpConfigured: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [dailyUsage, setDailyUsage] = useState<DailyUsageSummary | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatus>(defaultIntegrations);
  const [loading, setLoading] = useState<boolean>(false);

  const refreshIntegrations = useCallback(async () => {
    try {
      const status = await authApi.getIntegrationStatus();
      setIntegrations(status);
    } catch {
      // Keep default flags when offline
    }
  }, []);

  useEffect(() => {
    captureReferralUidFromUrl();
    void refreshIntegrations();
  }, [refreshIntegrations]);

  const syncEconomy = useCallback((balanceIirki?: number, nextUsage?: DailyUsageSummary) => {
    if (typeof balanceIirki === 'number' && Number.isFinite(balanceIirki)) {
      setUser((prev) => (prev ? { ...prev, balanceIirki } : prev));
    }
    if (nextUsage) {
      setDailyUsage(nextUsage);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await authApi.login({ email, password });
      setAuthToken(res.token);
      setUser(res.user);
      if (res.dailyUsage) setDailyUsage(res.dailyUsage);
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (displayName: string, email: string, password: string) => {
    setLoading(true);
    try {
      const refUid = captureReferralUidFromUrl();
      const domain = typeof window !== 'undefined' ? window.location.origin : '';
      const res = await authApi.register({
        displayName,
        email,
        password,
        refUid: refUid || undefined,
        domain,
      });
      setAuthToken(res.token);
      setUser(res.user);
      if (res.dailyUsage) setDailyUsage(res.dailyUsage);
      try {
        window.localStorage.removeItem(REF_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setDailyUsage(null);
  }, []);

  const updateProfile = useCallback(async (payload: { displayName?: string; avatarUrl?: string }) => {
    const res = await authApi.updateProfile(payload);
    setUser(res.user);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        dailyUsage,
        integrations,
        loading,
        login,
        register,
        logout,
        updateProfile,
        syncEconomy,
        refreshIntegrations,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return ctx;
}
