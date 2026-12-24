import type { IntegrationStatus, TransactionType, UserProfile } from '../types/auth';
import { getAuthToken } from './apiClient';

let inMemoryAdminToken: string | null = null;

export function setAdminToken(token: string | null) {
  inMemoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryAdminToken;
}

async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const activeToken = inMemoryAdminToken || getAuthToken();
  if (activeToken) {
    headers.set('Authorization', `Bearer ${activeToken}`);
  }
  const response = await fetch(path, { ...options, headers });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Ошибка запроса (${response.status})`);
  }
  return data;
}

export interface AdminBootstrapStatus {
  envConfigured: boolean;
  claimed: boolean;
  authenticated: boolean;
}

export interface AdminPrompt {
  id: string;
  slug: string;
  title: string;
  category: string;
  promptTemplate: string;
  updatedAt: string;
}

export interface AdminAsset {
  id: string;
  assetKey: string;
  filename: string;
  url: string;
  localPath: string;
  updatedAt: string;
}

export interface AdminLogRow {
  id?: string;
  channelId: string;
  userSocialId: string;
  userMessage: string;
  botReply: string;
  channelName: string;
  botId: string;
  llm: string;
  apiKey: string;
  tokensTotal: number;
  tokensInSource: number;
  tokensOutSource: number;
  functionError: string;
  functionCallParams: string;
  serverName: string;
  tokensUser: number;
  rub: number;
  createdAt?: string;
}

export interface LogFilterQuery {
  limit?: number;
  search?: string;
  channel?: string;
  uid?: string;
  status?: 'all' | 'success' | 'error';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'created_at' | 'tokens_total' | 'rub';
  sortDir?: 'asc' | 'desc';
}

export interface LogCostSummary {
  count: number;
  totalTokens: number;
  totalRub: number;
  avgRub: number;
  errorCount: number;
}

export interface AdminUserRow extends UserProfile {
  invitedCount: number;
}

export interface DbTableSummary {
  name: string;
  rowCount: number;
}

export interface DbColumnMeta {
  name: string;
  dataType: string;
  udtName: string;
  isNullable: boolean;
  isPrimaryKey: boolean;
  isGenerated: boolean;
  isEditable: boolean;
}

export interface DbTableDataResponse {
  table: string;
  primaryKey: string;
  columns: DbColumnMeta[];
  rows: Array<Record<string, unknown>>;
  total: number;
  limit: number;
  offset: number;
}

export const adminApi = {
  getBootstrapStatus(): Promise<AdminBootstrapStatus> {
    return adminRequest('/api/admin/bootstrap-status');
  },

  claim(password: string): Promise<{ token: string }> {
    return adminRequest('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  login(password: string): Promise<{ token: string }> {
    return adminRequest('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  getOverview(): Promise<{
    stats: { users: number; logs: number; prompts: number; assets: number };
    integrations: IntegrationStatus;
  }> {
    return adminRequest('/api/admin/overview');
  },

  listUsers(): Promise<{ users: AdminUserRow[] }> {
    return adminRequest('/api/admin/users');
  },

  adjustUserBalance(
    userId: string,
    payload: { amount: number; txType: Extract<TransactionType, 'purchase' | 'admin_adjust'>; description: string }
  ): Promise<{ ok: boolean; balanceIirki: number }> {
    return adminRequest(`/api/admin/users/${encodeURIComponent(userId)}/adjust-balance`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listLogs(query: LogFilterQuery = {}): Promise<{ logs: AdminLogRow[]; summary: LogCostSummary }> {
    const params = new URLSearchParams();
    if (query.limit) params.set('limit', String(query.limit));
    if (query.search) params.set('search', query.search);
    if (query.channel && query.channel !== 'all') params.set('channel', query.channel);
    if (query.uid) params.set('uid', query.uid);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    if (query.dateFrom) params.set('dateFrom', query.dateFrom);
    if (query.dateTo) params.set('dateTo', query.dateTo);
    if (query.sortBy) params.set('sortBy', query.sortBy);
    if (query.sortDir) params.set('sortDir', query.sortDir);
    return adminRequest(`/api/admin/logs?${params.toString()}`);
  },

  listPrompts(): Promise<{ prompts: AdminPrompt[] }> {
    return adminRequest('/api/admin/prompts');
  },

  savePrompt(payload: {
    slug: string;
    title: string;
    category: string;
    promptTemplate: string;
  }): Promise<{ prompt: AdminPrompt }> {
    return adminRequest('/api/admin/prompts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deletePrompt(slug: string): Promise<{ ok: boolean }> {
    return adminRequest(`/api/admin/prompts/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    });
  },

  listAssets(): Promise<{ assets: AdminAsset[] }> {
    return adminRequest('/api/admin/assets');
  },

  syncAssets(force = false): Promise<{
    uploaded: number;
    skipped: number;
    failed: Array<{ assetKey: string; error: string }>;
    assets: AdminAsset[];
  }> {
    return adminRequest('/api/admin/assets/sync', {
      method: 'POST',
      body: JSON.stringify({ force }),
    });
  },

  generateParallaxAssets(): Promise<{
    generated: Array<{ assetKey: string; url: string }>;
    failed: Array<{ assetKey: string; error: string }>;
    assets: AdminAsset[];
  }> {
    return adminRequest('/api/admin/assets/generate-parallax', {
      method: 'POST',
    });
  },

  updateAssetUrl(assetKey: string, url: string): Promise<{ asset: AdminAsset }> {
    return adminRequest(`/api/admin/assets/${encodeURIComponent(assetKey)}`, {
      method: 'PATCH',
      body: JSON.stringify({ url }),
    });
  },

  deleteAsset(assetKey: string): Promise<{ ok: boolean; assetKey: string }> {
    return adminRequest(`/api/admin/assets/${encodeURIComponent(assetKey)}`, {
      method: 'DELETE',
    });
  },

  listDbTables(): Promise<{ tables: DbTableSummary[]; mode: string }> {
    return adminRequest('/api/admin/db/tables');
  },

  getDbTableRows(
    table: string,
    query: { limit?: number; offset?: number; search?: string } = {}
  ): Promise<DbTableDataResponse> {
    const params = new URLSearchParams();
    if (query.limit) params.set('limit', String(query.limit));
    if (query.offset !== undefined) params.set('offset', String(query.offset));
    if (query.search) params.set('search', query.search);
    return adminRequest(`/api/admin/db/tables/${encodeURIComponent(table)}?${params.toString()}`);
  },

  updateDbRow(
    table: string,
    pkValue: string,
    values: Record<string, unknown>
  ): Promise<{ ok: boolean; row: Record<string, unknown> }> {
    return adminRequest(
      `/api/admin/db/tables/${encodeURIComponent(table)}/${encodeURIComponent(pkValue)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ values }),
      }
    );
  },

  deleteDbRow(
    table: string,
    pkValue: string
  ): Promise<{ ok: boolean; deleted: Record<string, unknown> }> {
    return adminRequest(
      `/api/admin/db/tables/${encodeURIComponent(table)}/${encodeURIComponent(pkValue)}`,
      {
        method: 'DELETE',
      }
    );
  },

  testBot(message?: string): Promise<{ reply: string; source: 'protalk' | 'preview'; chatId: string }> {
    return adminRequest('/api/admin/test-bot', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },
};
