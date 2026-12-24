import { env } from '../config/env.ts';
import { isSafeExternalApiBase } from '../utils/validators.ts';
import { PROTALK_SCHEMA_STATEMENTS } from './postgresSchema.ts';

interface ProxyQueryResponse<T = Record<string, unknown>> {
  rows?: T[];
  rowCount?: number;
  data?: T[];
  error?: string;
}

export function isProTalkProxyConfigured(): boolean {
  return Boolean(env.protalkDbProxyUrl && env.protalkDbUserId && env.protalkDbName);
}

export async function runProTalkQuery<T = Record<string, unknown>>(
  query: string,
  params: unknown[] = [],
  safeMode = true
): Promise<{ rows: T[]; rowCount: number }> {
  if (!isProTalkProxyConfigured()) {
    throw new Error('ProTalk HTTP Proxy DB не настроен (укажите PROTALK_DB_USER_ID).');
  }
  if (!isSafeExternalApiBase(env.protalkDbProxyUrl)) {
    throw new Error('Некорректный URL прокси базы данных ProTalk.');
  }

  const response = await fetch(env.protalkDbProxyUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-User-Id': env.protalkDbUserId,
    },
    body: JSON.stringify({
      database: env.protalkDbName,
      query,
      params,
      safeMode,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as ProxyQueryResponse<T>;
  if (!response.ok || payload.error) {
    throw new Error(payload.error || `ProTalk DB proxy вернул статус ${response.status}`);
  }

  const rows = Array.isArray(payload.rows)
    ? payload.rows
    : Array.isArray(payload.data)
      ? payload.data
      : [];
  const rowCount = typeof payload.rowCount === 'number' ? payload.rowCount : rows.length;
  return { rows, rowCount };
}

export async function initProTalkProxySchema(): Promise<void> {
  for (const statement of PROTALK_SCHEMA_STATEMENTS) {
    await runProTalkQuery(statement, [], false);
  }
}
