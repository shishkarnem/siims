import { env } from './env.ts';
import { dbRepository } from '../db/postgresClient.ts';

export interface RuntimeProTalkConfig {
  botId: number;
  botToken: string;
  apiBaseUrl: string;
  runFunctionUrl: string;
  bananaFunctionId: number;
  bananaBaseId: string;
  bananaLogUrl: string;
  fileUploadUrl: string;
  uploadToken: string;
  telegramBotToken: string;
  telegramAdminChatId: string;
  telegramProxyUrl: string;
  tokenSource: 'db' | 'env' | 'unset';
  uploadTokenSource: 'db' | 'env' | 'unset';
  telegramSource: 'db' | 'env' | 'unset';
}

const CACHE_TTL_MS = 30_000;
let cachedConfig: RuntimeProTalkConfig | null = null;
let cachedAt = 0;

export function invalidateRuntimeConfigCache(): void {
  cachedConfig = null;
  cachedAt = 0;
}

/**
 * Loads ProTalk Bot, Nano Banana 3 (829), and Storage credentials from PostgreSQL `siims_settings`
 * first so tokens and function IDs never live in source code.
 */
export async function getRuntimeProTalkConfig(forceFresh = false): Promise<RuntimeProTalkConfig> {
  const now = Date.now();
  if (!forceFresh && cachedConfig && now - cachedAt < CACHE_TTL_MS) {
    return cachedConfig;
  }

  const read = async (key: string): Promise<string> => {
    try {
      return (await dbRepository.getSetting(key))?.trim() || '';
    } catch {
      return '';
    }
  };

  const [
    dbBotId,
    dbBotToken,
    dbApiBase,
    dbRunFnUrl,
    dbBananaFnId,
    dbBananaBaseId,
    dbBananaLogUrl,
    dbFileUploadUrl,
    dbUploadToken,
    dbTgToken,
    dbTgChatId,
    dbTgProxyUrl,
  ] = await Promise.all([
    read('protalk_bot_id'),
    read('protalk_bot_token'),
    read('protalk_api_base_url'),
    read('protalk_run_function_url'),
    read('protalk_banana_function_id'),
    read('protalk_banana_base_id'),
    read('protalk_banana_log_url'),
    read('protalk_file_upload_url'),
    read('protalk_upload_token'),
    read('telegram_bot_token'),
    read('telegram_admin_chat_id'),
    read('telegram_proxy_url'),
  ]);

  const botToken = dbBotToken || env.protalkBotToken || '';
  const uploadToken = dbUploadToken || env.protalkUploadToken || '';
  const telegramBotToken = dbTgToken || process.env.TELEGRAM_BOT_TOKEN || '';
  const telegramAdminChatId = dbTgChatId || process.env.TELEGRAM_ADMIN_CHAT_ID || '';

  const cfg: RuntimeProTalkConfig = {
    botId: Number(dbBotId || env.protalkBotId || 75354),
    botToken,
    apiBaseUrl: dbApiBase || env.protalkApiBaseUrl || 'https://eu1.api.pro-talk.ru',
    runFunctionUrl: dbRunFnUrl || 'https://api.pro-talk.ru/api/v1.0/run_function',
    bananaFunctionId: Number(dbBananaFnId || 829),
    bananaBaseId: dbBananaBaseId || '',
    bananaLogUrl: dbBananaLogUrl || '',
    fileUploadUrl: dbFileUploadUrl || env.protalkFileUploadUrl || 'https://file.pro-talk.ru/tgf',
    uploadToken,
    telegramBotToken,
    telegramAdminChatId,
    telegramProxyUrl: (dbTgProxyUrl || 'https://eu1.account.dialog.ai.atiks.org').replace(/\/+$/, ''),
    tokenSource: dbBotToken ? 'db' : env.protalkBotToken ? 'env' : 'unset',
    uploadTokenSource: dbUploadToken ? 'db' : env.protalkUploadToken ? 'env' : 'unset',
    telegramSource: dbTgToken ? 'db' : process.env.TELEGRAM_BOT_TOKEN ? 'env' : 'unset',
  };

  cachedConfig = cfg;
  cachedAt = now;
  return cfg;
}

export async function getMaskedRuntimeSettings(): Promise<{
  botId: string;
  apiBaseUrl: string;
  runFunctionUrl: string;
  bananaFunctionId: string;
  bananaBaseId: string;
  bananaLogUrl: string;
  fileUploadUrl: string;
  telegramAdminChatId: string;
  telegramProxyUrl: string;
  hasBotToken: boolean;
  hasUploadToken: boolean;
  hasTelegramBotToken: boolean;
  tokenSource: 'db' | 'env' | 'unset';
  uploadTokenSource: 'db' | 'env' | 'unset';
  telegramSource: 'db' | 'env' | 'unset';
}> {
  const cfg = await getRuntimeProTalkConfig(true);
  return {
    botId: String(cfg.botId),
    apiBaseUrl: cfg.apiBaseUrl,
    runFunctionUrl: cfg.runFunctionUrl,
    bananaFunctionId: String(cfg.bananaFunctionId),
    bananaBaseId: cfg.bananaBaseId,
    bananaLogUrl: cfg.bananaLogUrl,
    fileUploadUrl: cfg.fileUploadUrl,
    telegramAdminChatId: cfg.telegramAdminChatId,
    telegramProxyUrl: cfg.telegramProxyUrl,
    hasBotToken: Boolean(cfg.botToken),
    hasUploadToken: Boolean(cfg.uploadToken),
    hasTelegramBotToken: Boolean(cfg.telegramBotToken),
    tokenSource: cfg.tokenSource,
    uploadTokenSource: cfg.uploadTokenSource,
    telegramSource: cfg.telegramSource,
  };
}
