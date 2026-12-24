import { Router } from 'express';
import { dbRepository, isDatabasePersistent } from '../db/postgresClient.ts';
import { economyRepo } from '../db/economyRepo.ts';
import { toPublicUser } from '../db/postgresSchema.ts';
import {
  createSessionToken,
  generateResetToken,
  hashPassword,
  hashResetToken,
  verifyPassword,
} from '../utils/crypto.ts';
import {
  isSafeImageUrl,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  sanitizeText,
} from '../utils/validators.ts';
import { env, getIntegrationStatus } from '../config/env.ts';
import { IIRKI_REFERRAL_BONUS, IIRKI_SIGNUP_BONUS, RESET_TOKEN_TTL_MS } from '../config/constants.ts';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.ts';
import { notifyAdminByTemplate, sendPasswordResetEmail } from '../services/emailService.ts';
import { resolveImageForPersistence } from '../services/fileStorageService.ts';

export const authRouter = Router();

function resolveRequestDomain(req: { body?: { domain?: unknown }; headers?: Record<string, unknown> }): string {
  const fromBody = sanitizeText(req.body?.domain, 120);
  if (fromBody && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?/.test(fromBody)) {
    return fromBody.replace(/\/+$/, '');
  }
  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin.trim() : '';
  if (origin && /^https?:\/\//.test(origin)) return origin.replace(/\/+$/, '');
  const host = typeof req.headers?.host === 'string' ? req.headers.host.trim() : '';
  if (host) return `https://${host}`;
  return env.appUrl || '—';
}

authRouter.get('/status', (_req, res) => {
  res.json(getIntegrationStatus());
});

authRouter.get('/public-profile/:uid', async (req, res) => {
  try {
    const uid = sanitizeText(req.params.uid, 16);
    if (!/^\d{11}$/.test(uid)) {
      res.status(400).json({ error: 'Некорректный UID профиля.' });
      return;
    }
    const user = await dbRepository.findUserByUid(uid);
    if (!user) {
      res.status(404).json({ error: 'Профиль не найден.' });
      return;
    }
    res.json({
      profile: {
        uid: user.uid,
        role: user.role,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error('Ошибка чтения публичного профиля:', err);
    res.status(500).json({ error: 'Не удалось загрузить профиль.' });
  }
});

authRouter.post('/register', async (req, res) => {
  try {
    const emailRaw = req.body?.email;
    const passwordRaw = req.body?.password;
    const displayName = sanitizeText(req.body?.displayName, 60) || 'Стилист';
    const refUidRaw = sanitizeText(req.body?.refUid, 16);
    const domain = resolveRequestDomain(req);

    if (!isValidEmail(emailRaw)) {
      res.status(400).json({ error: 'Укажите корректный адрес электронной почты.' });
      return;
    }
    if (!isValidPassword(passwordRaw)) {
      res.status(400).json({ error: 'Пароль должен содержать не менее 6 символов.' });
      return;
    }

    const email = normalizeEmail(emailRaw);
    const existing = await dbRepository.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'Пользователь с такой почтой уже зарегистрирован.' });
      return;
    }

    const uid = await dbRepository.generateUniqueUid();
    const assets = await dbRepository.getAssetUrlMap();
    const user = await dbRepository.createUser({
      uid,
      email,
      displayName,
      passwordHash: hashPassword(passwordRaw),
      avatarUrl: assets.casualLook || '',
      balanceIirki: IIRKI_SIGNUP_BONUS,
    });

    await economyRepo.recordTransaction({
      userId: user.id,
      uid: user.uid,
      amount: IIRKI_SIGNUP_BONUS,
      balanceAfter: IIRKI_SIGNUP_BONUS,
      txType: 'signup_bonus',
      description: `Приветственный бонус за регистрацию (+${IIRKI_SIGNUP_BONUS} ИИрок)`,
      meta: { domain },
    });

    let grantedRef = false;
    let inviterUid = '—';
    if (/^\d{11}$/.test(refUidRaw) && refUidRaw !== user.uid) {
      const inviter = await dbRepository.findUserByUid(refUidRaw);
      if (inviter) {
        grantedRef = await economyRepo.grantReferralBonusIfEligible(user, refUidRaw);
        if (grantedRef) {
          user.referredByUid = inviter.uid;
          user.referralBonusGranted = true;
          inviterUid = inviter.uid;
          void notifyAdminByTemplate('tg_admin_referral', {
            bonus: IIRKI_REFERRAL_BONUS,
            inviterName: inviter.displayName,
            inviterUid: inviter.uid,
            invitedName: user.displayName,
            invitedUid: user.uid,
            domain,
          });
        }
      }
    }

    void notifyAdminByTemplate('tg_admin_registration', {
      displayName: user.displayName,
      email: user.email,
      uid: user.uid,
      role: user.role,
      balance: user.balanceIirki,
      domain,
      referredByUid: grantedRef ? inviterUid : '—',
    });

    const dailyUsage = await economyRepo.getDailyUsage(user.id);
    const token = createSessionToken(user.id, user.uid, user.email);
    res.status(201).json({ token, user: toPublicUser(user), dailyUsage });
  } catch (err) {
    console.error('Ошибка регистрации:', err);
    res.status(500).json({ error: 'Не удалось создать аккаунт.' });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const emailRaw = req.body?.email;
    const passwordRaw = req.body?.password;

    if (!isValidEmail(emailRaw) || typeof passwordRaw !== 'string') {
      res.status(400).json({ error: 'Введите почту и пароль.' });
      return;
    }

    const email = normalizeEmail(emailRaw);
    const user = await dbRepository.findUserByEmail(email);
    if (!user || !verifyPassword(passwordRaw, user.passwordHash)) {
      res.status(401).json({ error: 'Неверная почта или пароль.' });
      return;
    }

    const dailyUsage = await economyRepo.getDailyUsage(user.id);
    const token = createSessionToken(user.id, user.uid, user.email);
    res.json({ token, user: toPublicUser(user), dailyUsage });
  } catch (err) {
    console.error('Ошибка входа:', err);
    res.status(500).json({ error: 'Не удалось выполнить вход.' });
  }
});

authRouter.post('/forgot-password', async (req, res) => {
  try {
    const emailRaw = req.body?.email;
    if (!isValidEmail(emailRaw)) {
      res.status(400).json({ error: 'Укажите корректный адрес электронной почты.' });
      return;
    }
    const email = normalizeEmail(emailRaw);
    const user = await dbRepository.findUserByEmail(email);
    let smtpMode: 'smtp' | 'pending' = 'pending';

    if (user) {
      const rawToken = generateResetToken();
      await dbRepository.createResetToken({
        userId: user.id,
        tokenHash: hashResetToken(rawToken),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
        used: false,
      });

      const resetLink = `${env.appUrl.replace(/\/+$/, '')}/?resetToken=${encodeURIComponent(rawToken)}`;
      const delivery = await sendPasswordResetEmail({ toEmail: user.email, resetLink });
      smtpMode = delivery.mode;
    }

    const message =
      smtpMode === 'smtp'
        ? 'Если указанная почта зарегистрирована, письмо со ссылкой для сброса пароля отправлено.'
        : 'Если указанная почта зарегистрирована, мы подготовили запрос на восстановление пароля.';

    res.json({ ok: true, mode: smtpMode, message });
  } catch (err) {
    console.error('Ошибка восстановления пароля:', err);
    res.status(500).json({ error: 'Не удалось обработать запрос восстановления.' });
  }
});

authRouter.post('/reset-password', async (req, res) => {
  try {
    const token = sanitizeText(req.body?.token, 128);
    const newPassword = req.body?.password;
    if (!token || !isValidPassword(newPassword)) {
      res.status(400).json({ error: 'Некорректная ссылка или пароль короче 6 символов.' });
      return;
    }
    const record = await dbRepository.consumeResetToken(hashResetToken(token));
    if (!record) {
      res.status(400).json({ error: 'Ссылка недействительна или срок ее действия истек.' });
      return;
    }
    await dbRepository.updateUserPassword(record.userId, hashPassword(newPassword));
    res.json({ ok: true, message: 'Пароль успешно обновлен.' });
  } catch (err) {
    console.error('Ошибка сброса пароля:', err);
    res.status(500).json({ error: 'Не удалось обновить пароль.' });
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const dailyUsage = await economyRepo.getDailyUsage(req.authUser!.id);
  res.json({
    user: toPublicUser(req.authUser!),
    dailyUsage,
    integrations: getIntegrationStatus(),
  });
});

authRouter.get('/economy', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const [balanceIirki, dailyUsage, transactions, referrals] = await Promise.all([
      economyRepo.getBalance(user.id),
      economyRepo.getDailyUsage(user.id),
      economyRepo.listTransactions(user.id, 150),
      economyRepo.getReferralOverview(user),
    ]);
    res.json({
      balanceIirki,
      dailyUsage,
      transactions,
      referrals,
    });
  } catch (err) {
    console.error('Ошибка загрузки баланса и реферальной программы:', err);
    res.status(500).json({ error: 'Не удалось загрузить историю ИИрок и рефералов.' });
  }
});

authRouter.patch('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const current = req.authUser!;
    const displayName = sanitizeText(req.body?.displayName, 60) || current.displayName;
    const rawAvatar = req.body?.avatarUrl;
    let avatarUrl = current.avatarUrl;

    if (rawAvatar !== undefined) {
      if (!isSafeImageUrl(rawAvatar)) {
        res.status(400).json({ error: 'Неподдерживаемый формат изображения аватара.' });
        return;
      }
      const stored = await resolveImageForPersistence({
        imageUrl: rawAvatar,
        filenamePrefix: `avatar-${current.id}`,
        targetTable: 'siims_users',
        targetColumn: 'avatar_url',
        dbActive: isDatabasePersistent(),
      });
      avatarUrl = stored.url;
    }

    const updated = await dbRepository.updateUserProfile(current.id, displayName, avatarUrl);
    if (!updated) {
      res.status(404).json({ error: 'Профиль не найден.' });
      return;
    }
    res.json({ user: toPublicUser(updated) });
  } catch (err) {
    console.error('Ошибка обновления профиля:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Не удалось сохранить изменения профиля.' });
  }
});

authRouter.post('/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const current = req.authUser!;
    const oldPassword = req.body?.currentPassword;
    const newPassword = req.body?.newPassword;

    if (typeof oldPassword !== 'string' || !verifyPassword(oldPassword, current.passwordHash)) {
      res.status(400).json({ error: 'Текущий пароль указан неверно.' });
      return;
    }
    if (!isValidPassword(newPassword)) {
      res.status(400).json({ error: 'Новый пароль должен содержать минимум 6 символов.' });
      return;
    }

    await dbRepository.updateUserPassword(current.id, hashPassword(newPassword));
    res.json({ ok: true, message: 'Пароль успешно изменен.' });
  } catch (err) {
    console.error('Ошибка смены пароля:', err);
    res.status(500).json({ error: 'Не удалось изменить пароль.' });
  }
});
