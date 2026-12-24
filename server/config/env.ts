import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeSessionSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  sessionSecret: process.env.SESSION_SECRET || runtimeSessionSecret,
  protalkDbProxyUrl: process.env.PROTALK_DB_PROXY_URL || 'https://db.pro-talk.ru/api/proxy/query',
  protalkDbName: process.env.PROTALK_DB_NAME || 'siims',
  protalkDbUserId: process.env.PROTALK_DB_USER_ID || '',
  protalkFileUploadUrl: process.env.PROTALK_FILE_UPLOAD_URL || 'https://file.pro-talk.ru/tgf',
  protalkUploadToken: process.env.PROTALK_UPLOAD_TOKEN || '',
  protalkApiBaseUrl: process.env.PROTALK_API_BASE_URL || 'https://eu1.api.pro-talk.ru',
  protalkBotId: Number(process.env.PROTALK_BOT_ID || 75354),
  protalkBotToken: process.env.PROTALK_BOT_TOKEN || '',
  adminPasscode: process.env.ADMIN_PASSCODE || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || '',
};

export function getIntegrationStatus() {
  const proxyActive = Boolean(env.protalkDbProxyUrl && env.protalkDbUserId && env.protalkDbName);
  const botActive = Boolean(env.protalkBotId && env.protalkBotToken);
  return {
    postgresConfigured: proxyActive,
    postgresMode: proxyActive ? 'protalk-proxy' : 'preview',
    fileStorageConfigured: Boolean(env.protalkFileUploadUrl && env.protalkUploadToken),
    protalkAiConfigured: botActive,
    protalkVisionConfigured: botActive,
    protalkImageConfigured: botActive,
    smtpConfigured: Boolean(env.smtpHost && env.smtpUser && env.smtpPass && env.smtpFrom),
    adminEnvConfigured: Boolean(env.adminPasscode),
  };
}
