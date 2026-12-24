import nodemailer from 'nodemailer';
import { env } from '../config/env.ts';
import { getRuntimeProTalkConfig } from '../config/runtimeConfig.ts';
import { dbRepository } from '../db/postgresClient.ts';
import { DEFAULT_PROMPTS } from '../db/postgresSchema.ts';

export async function sendPasswordResetEmail(params: {
  toEmail: string;
  resetLink: string;
}): Promise<{ delivered: boolean; mode: 'smtp' | 'pending' }> {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass || !env.smtpFrom) {
    return { delivered: false, mode: 'pending' };
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  await transporter.sendMail({
    from: env.smtpFrom,
    to: params.toEmail,
    subject: 'Восстановление пароля — Siims',
    text: `Для сброса пароля в приложении Siims перейдите по ссылке (действительна 30 минут): ${params.resetLink}`,
  });

  return { delivered: true, mode: 'smtp' };
}

function formatMoscowTimestamp(): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date());
}

/**
 * Always sends Telegram admin alerts through the configured RU proxy first,
 * automatically falling back to api.telegram.org if the proxy fails.
 */
export async function sendTelegramAdminNotification(text: string): Promise<{
  sent: boolean;
  via: 'proxy' | 'direct' | 'none';
}> {
  try {
    const cfg = await getRuntimeProTalkConfig();
    if (!cfg.telegramBotToken || !cfg.telegramAdminChatId) {
      return { sent: false, via: 'none' };
    }

    const proxyBase = (cfg.telegramProxyUrl || 'https://eu1.account.dialog.ai.atiks.org').replace(/\/+$/, '');
    const payload = JSON.stringify({
      chat_id: cfg.telegramAdminChatId,
      text: text.slice(0, 4000),
      disable_web_page_preview: true,
    });

    const sendTo = async (base: string): Promise<boolean> => {
      const url = `${base}/bot${cfg.telegramBotToken}/sendMessage`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok;
    };

    try {
      if (await sendTo(proxyBase)) {
        return { sent: true, via: 'proxy' };
      }
    } catch {
      // Fall back to direct Telegram API
    }

    try {
      if (await sendTo('https://api.telegram.org')) {
        return { sent: true, via: 'direct' };
      }
    } catch {
      // Swallow so notifications never break user flows
    }

    return { sent: false, via: 'none' };
  } catch {
    return { sent: false, via: 'none' };
  }
}

export async function notifyAdminByTemplate(
  slug: 'tg_admin_registration' | 'tg_admin_referral' | 'tg_admin_purchase',
  vars: Record<string, string | number>
): Promise<void> {
  try {
    const dbPrompt = await dbRepository.getPromptBySlug(slug);
    const fallback = DEFAULT_PROMPTS.find((p) => p.slug === slug)?.promptTemplate || '';
    let message = dbPrompt?.promptTemplate || fallback;
    const enriched: Record<string, string | number> = {
      timestamp: formatMoscowTimestamp(),
      ...vars,
    };
    for (const [k, v] of Object.entries(enriched)) {
      message = message.replaceAll(`{{${k}}}`, String(v ?? '—'));
    }
    await sendTelegramAdminNotification(message);
  } catch (err) {
    console.error('Предупреждение отправки Telegram уведомления:', err);
  }
}
