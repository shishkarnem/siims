export type UserRole = 'super_admin' | 'model';

export const SUPER_ADMIN_UID = '98729076058';

export function getRoleLabel(role?: UserRole): string {
  return role === 'super_admin' ? 'Супер-админ' : 'Модель';
}

export interface UserProfile {
  id: string;
  uid: string;
  role: UserRole;
  email: string;
  displayName: string;
  avatarUrl: string;
  balanceIirki: number;
  referredByUid: string | null;
  createdAt: string;
}

export interface PublicProfileSummary {
  uid: string;
  role: UserRole;
  displayName: string;
  avatarUrl: string;
  createdAt: string;
}

export interface DailyUsageSummary {
  usageDate: string;
  nextResetAt?: string;
  freeGenerationsUsed: number;
  freeGenerationsLimit: number;
  freeGenerationsLeft: number;
  freeRecognitionsUsed: number;
  freeRecognitionsLimit: number;
  freeRecognitionsLeft: number;
}

export type TransactionType =
  | 'signup_bonus'
  | 'referral_bonus'
  | 'purchase'
  | 'generation_charge'
  | 'generation_refund'
  | 'stylist_message'
  | 'collage_selection'
  | 'wardrobe_recognition'
  | 'wardrobe_refund'
  | 'admin_adjust';

export interface IirkiTransaction {
  id: string;
  userId: string;
  uid: string;
  amount: number;
  balanceAfter: number;
  txType: TransactionType;
  description: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface ReferralProfileSummary {
  uid: string;
  displayName: string;
  avatarUrl: string;
  createdAt: string;
}

export interface ReferralOverview {
  referrer: ReferralProfileSummary | null;
  invited: Array<ReferralProfileSummary & { bonusGranted: boolean }>;
  totalEarned: number;
}

export interface EconomyOverview {
  balanceIirki: number;
  dailyUsage: DailyUsageSummary;
  transactions: IirkiTransaction[];
  referrals: ReferralOverview;
}

export interface IntegrationStatus {
  postgresConfigured: boolean;
  postgresMode?: 'protalk-proxy' | 'postgres' | 'preview';
  fileStorageConfigured?: boolean;
  protalkAiConfigured: boolean;
  protalkVisionConfigured: boolean;
  protalkImageConfigured: boolean;
  smtpConfigured: boolean;
  adminEnvConfigured?: boolean;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
  dailyUsage?: DailyUsageSummary;
}

export type AuthModalMode = 'login' | 'register' | 'forgot' | 'reset';
