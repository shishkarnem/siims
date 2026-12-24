import { apiRequest } from './apiClient';
import type {
  AuthResponse,
  DailyUsageSummary,
  EconomyOverview,
  IntegrationStatus,
  PublicProfileSummary,
  UserProfile,
} from '../types/auth';

export const authApi = {
  getIntegrationStatus(): Promise<IntegrationStatus> {
    return apiRequest<IntegrationStatus>('/api/auth/status');
  },

  getAssets(): Promise<{ assets: Record<string, string> }> {
    return apiRequest('/api/assets');
  },

  getPublicProfile(uid: string): Promise<{ profile: PublicProfileSummary }> {
    return apiRequest(`/api/auth/public-profile/${encodeURIComponent(uid)}`);
  },

  register(payload: {
    displayName: string;
    email: string;
    password: string;
    refUid?: string;
    domain?: string;
  }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  forgotPassword(email: string): Promise<{ ok: boolean; mode: 'smtp' | 'pending'; message: string }> {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(token: string, password: string): Promise<{ ok: boolean; message: string }> {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  },

  getMe(): Promise<{ user: UserProfile; dailyUsage?: DailyUsageSummary; integrations: IntegrationStatus }> {
    return apiRequest('/api/auth/me');
  },

  getEconomy(): Promise<EconomyOverview> {
    return apiRequest('/api/auth/economy');
  },

  updateProfile(payload: { displayName?: string; avatarUrl?: string }): Promise<{ user: UserProfile }> {
    return apiRequest('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  changePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean; message: string }> {
    return apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};
