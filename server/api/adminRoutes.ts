import { Router } from 'express';
import { env, getIntegrationStatus } from '../config/env.ts';
import { getMaskedRuntimeSettings, invalidateRuntimeConfigCache } from '../config/runtimeConfig.ts';
import { dbRepository } from '../db/postgresClient.ts';
import { economyRepo } from '../db/economyRepo.ts';
import { toPublicUser, type LogFilterOptions, type TransactionType } from '../db/postgresSchema.ts';
import { checkIsSuperAdminOrToken, requireAdmin } from '../services/authService.ts';
import { notifyAdminByTemplate } from '../services/emailService.ts';
import { mirrorRemoteImageToStorage, syncLocalAssetsToProTalk } from '../services/fileStorageService.ts';
import { askStylistAssistant, callNanoBanana3 } from '../services/protalkService.ts';
import {
  createAdminSessionToken,
  generateGuestChatId,
  hashPassword,
  timingSafeStringMatch,
  verifyPassword,
} from '../utils/crypto.ts';
import { isSafeImageUrl, sanitizeText } from '../utils/validators.ts';
import { dbTableRouter } from './admin/dbTableRoutes.ts';

const ADMIN_HASH_SETTING_KEY = 'system_admin_password_hash';

const EDITABLE_SETTING_KEYS = new Set([
  'protalk_bot_id',
  'protalk_bot_token',
  'protalk_api_base_url',
  'protalk_run_function_url',
  'protalk_banana_function_id',
  'protalk_banana_base_id',
  'protalk_banana_log_url',
  'protalk_file_upload_url',
  'protalk_upload_token',
  'telegram_bot_token',
  'telegram_admin_chat_id',
  'telegram_proxy_url',
]);

export const adminRouter = Router();

adminRouter.get('/bootstrap-status', async (req, res) => {
  try {
    const storedHash = await dbRepository.getSetting(ADMIN_HASH_SETTING_KEY);
    const authenticated = await checkIsSuperAdminOrToken(req);

    res.json({
      envConfigured: Boolean(env.adminPasscode),
      claimed: Boolean(storedHash),
      authenticated,
    });
  } catch (err) {
    console.error('Ошибка проверки статуса админки:', err);
    res.status(500).json({ error: 'Не удалось проверить статус панели управления.' });
  }
});

adminRouter.post('/claim', async (req, res) => {
  try {
    if (env.adminPasscode) {
      res.status(409).json({ error: 'Пароль администратора уже задан в секретах окружения (ADMIN_PASSCODE).' });
      return;
    }
    const existing = await dbRepository.getSetting(ADMIN_HASH_SETTING_KEY);
    if (existing) {
      res.status(409).json({ error: 'Панель администратора уже активирована. Используйте вход.' });
      return;
    }
    const password = req.body?.password;
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Придумайте надежный пароль длиной не менее 8 символов.' });
      return;
    }
    await dbRepository.setSetting(ADMIN_HASH_SETTING_KEY, hashPassword(password));
    const token = createAdminSessionToken();
    res.status(201).json({ token });
  } catch (err) {
    console.error('Ошибка первичной настройки админки:', err);
    res.status(500).json({ error: 'Не удалось сохранить пароль администратора.' });
  }
});

adminRouter.post('/login', async (req, res) => {
  try {
    const password = req.body?.password;
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Введите пароль администратора.' });
      return;
    }

    if (env.adminPasscode) {
      if (!timingSafeStringMatch(password, env.adminPasscode)) {
        res.status(401).json({ error: 'Неверный пароль администратора.' });
        return;
      }
      res.json({ token: createAdminSessionToken() });
      return;
    }

    const storedHash = await dbRepository.getSetting(ADMIN_HASH_SETTING_KEY);
    if (!storedHash) {
      res.status(409).json({ error: 'Сначала задайте пароль администратора (первый запуск).' });
      return;
    }

    if (!verifyPassword(password, storedHash)) {
      res.status(401).json({ error: 'Неверный пароль администратора.' });
      return;
    }
    res.json({ token: createAdminSessionToken() });
  } catch (err) {
    console.error('Ошибка входа администратора:', err);
    res.status(500).json({ error: 'Не удалось выполнить вход.' });
  }
});

// Protected routes below
adminRouter.use(requireAdmin);
adminRouter.use('/db', dbTableRouter);

adminRouter.get('/overview', async (_req, res) => {
  try {
    const stats = await dbRepository.getStats();
    res.json({
      stats,
      integrations: getIntegrationStatus(),
    });
  } catch (err) {
    console.error('Ошибка сводки админки:', err);
    res.status(500).json({ error: 'Не удалось загрузить статистику.' });
  }
});

adminRouter.get('/users', async (_req, res) => {
  try {
    const [users, refCounts] = await Promise.all([
      dbRepository.listAllUsers(),
      economyRepo.getReferralCountsByUid(),
    ]);
    res.json({
      users: users.map((u) => ({
        ...toPublicUser(u),
        invitedCount: refCounts[u.uid] || 0,
      })),
    });
  } catch (err) {
    console.error('Ошибка списка пользователей:', err);
    res.status(500).json({ error: 'Не удалось загрузить пользователей.' });
  }
});

adminRouter.post('/users/:id/adjust-balance', async (req, res) => {
  try {
    const userId = sanitizeText(req.params.id, 64);
    const amountRaw = Number(req.body?.amount);
    const txType: TransactionType = req.body?.txType === 'purchase' ? 'purchase' : 'admin_adjust';
    const description = sanitizeText(req.body?.description, 240) || (txType === 'purchase' ? 'Покупка ИИрок' : 'Корректировка баланса администратором');

    if (!Number.isFinite(amountRaw) || Math.trunc(amountRaw) === 0 || Math.abs(amountRaw) > 1_000_000) {
      res.status(400).json({ error: 'Укажите ненулевую сумму ИИрок (до 1 000 000).' });
      return;
    }

    const target = await dbRepository.findUserById(userId);
    if (!target) {
      res.status(404).json({ error: 'Пользователь не найден.' });
      return;
    }

    const delta = Math.trunc(amountRaw);
    const result = await economyRepo.adjustBalance({
      userId: target.id,
      uid: target.uid,
      amount: delta,
      txType,
      description,
      meta: { byAdmin: true },
    });

    if (!result.ok) {
      res.status(400).json({ error: result.error || 'Не удалось изменить баланс.' });
      return;
    }

    if (txType === 'purchase' && delta > 0) {
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : env.appUrl || '—';
      void notifyAdminByTemplate('tg_admin_purchase', {
        displayName: target.displayName,
        email: target.email,
        uid: target.uid,
        txType: 'Покупка / пополнение',
        amount: delta,
        balanceAfter: result.balanceAfter,
        description,
        domain: origin,
      });
    }

    res.json({
      ok: true,
      balanceIirki: result.balanceAfter,
      transaction: result.transaction,
    });
  } catch (err) {
    console.error('Ошибка корректировки баланса:', err);
    res.status(500).json({ error: 'Не удалось обновить баланс пользователя.' });
  }
});

adminRouter.get('/logs', async (req, res) => {
  try {
    const sortByRaw = sanitizeText(req.query.sortBy, 32);
    const sortBy: LogFilterOptions['sortBy'] =
      sortByRaw === 'tokens_total' || sortByRaw === 'rub' ? sortByRaw : 'created_at';
    const sortDir: LogFilterOptions['sortDir'] = req.query.sortDir === 'asc' ? 'asc' : 'desc';
    const statusRaw = sanitizeText(req.query.status, 16);
    const status: LogFilterOptions['status'] =
      statusRaw === 'error' || statusRaw === 'success' ? statusRaw : 'all';

    const { logs, summary } = await economyRepo.listLogsFiltered({
      limit: Number(req.query.limit || 150),
      search: sanitizeText(req.query.search, 120),
      channel: sanitizeText(req.query.channel, 64),
      uid: sanitizeText(req.query.uid, 64),
      status,
      dateFrom: sanitizeText(req.query.dateFrom, 16),
      dateTo: sanitizeText(req.query.dateTo, 16),
      sortBy,
      sortDir,
    });
    res.json({ logs, summary });
  } catch (err) {
    console.error('Ошибка чтения логов:', err);
    res.status(500).json({ error: 'Не удалось загрузить таблицу logs.' });
  }
});

adminRouter.get('/settings', async (_req, res) => {
  try {
    const settings = await getMaskedRuntimeSettings();
    res.json({ settings });
  } catch (err) {
    console.error('Ошибка чтения настроек:', err);
    res.status(500).json({ error: 'Не удалось загрузить настройки.' });
  }
});

adminRouter.post('/settings', async (req, res) => {
  try {
    const updates = req.body?.settings;
    if (!updates || typeof updates !== 'object') {
      res.status(400).json({ error: 'Некорректный формат настроек.' });
      return;
    }
    let updatedCount = 0;
    for (const [key, rawVal] of Object.entries(updates as Record<string, unknown>)) {
      if (!EDITABLE_SETTING_KEYS.has(key)) continue;
      if (typeof rawVal !== 'string') continue;
      const trimmed = rawVal.trim();
      if (!trimmed) continue; // Keep existing secret if empty in form
      await dbRepository.setSetting(key, trimmed.slice(0, 1000));
      updatedCount += 1;
    }
    invalidateRuntimeConfigCache();
    res.json({ ok: true, updatedCount, settings: await getMaskedRuntimeSettings() });
  } catch (err) {
    console.error('Ошибка сохранения настроек:', err);
    res.status(500).json({ error: 'Не удалось сохранить настройки.' });
  }
});

adminRouter.get('/prompts', async (_req, res) => {
  try {
    const prompts = await dbRepository.listPrompts();
    res.json({ prompts });
  } catch (err) {
    console.error('Ошибка чтения промптов:', err);
    res.status(500).json({ error: 'Не удалось загрузить промпты.' });
  }
});

adminRouter.post('/prompts', async (req, res) => {
  try {
    const slug = sanitizeText(req.body?.slug, 64).toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const title = sanitizeText(req.body?.title, 120);
    const category = sanitizeText(req.body?.category, 40) || 'general';
    const promptTemplate = typeof req.body?.promptTemplate === 'string' ? req.body.promptTemplate.trim().slice(0, 6000) : '';

    if (!slug || !title || !promptTemplate) {
      res.status(400).json({ error: 'Заполните slug (латиница), название и текст промпта.' });
      return;
    }

    const saved = await dbRepository.upsertPrompt({ slug, title, category, promptTemplate });
    res.json({ prompt: saved });
  } catch (err) {
    console.error('Ошибка сохранения промпта:', err);
    res.status(500).json({ error: 'Не удалось сохранить промпт.' });
  }
});

adminRouter.delete('/prompts/:slug', async (req, res) => {
  try {
    const slug = sanitizeText(req.params.slug, 64).toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!slug) {
      res.status(400).json({ error: 'Некорректный slug промпта.' });
      return;
    }
    const removed = await dbRepository.deletePrompt(slug);
    if (!removed) {
      res.status(404).json({ error: 'Промпт не найден.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Ошибка удаления промпта:', err);
    res.status(500).json({ error: 'Не удалось удалить промпт.' });
  }
});

adminRouter.get('/assets', async (_req, res) => {
  try {
    const assets = await dbRepository.listAssets();
    res.json({ assets });
  } catch (err) {
    console.error('Ошибка загрузки ассетов:', err);
    res.status(500).json({ error: 'Не удалось загрузить список изображений.' });
  }
});

adminRouter.post('/assets/sync', async (req, res) => {
  try {
    const force = Boolean(req.body?.force);
    const deleteLocal = req.body?.deleteLocal !== false;
    const result = await syncLocalAssetsToProTalk(force, deleteLocal);
    res.json(result);
  } catch (err) {
    console.error('Ошибка синхронизации ассетов:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Не удалось синхронизировать изображения.' });
  }
});

adminRouter.post('/assets/generate-parallax', async (req, res) => {
  try {
    const generated: Array<{ assetKey: string; url: string }> = [];
    const failed: Array<{ assetKey: string; error: string }> = [];

    const saveLayer = async (
      assetKey: string,
      ext: 'jpg' | 'png',
      prompt: string,
      aspectRatio: '16:9' | '3:4',
      background: 'transparent' | 'opaque',
      imageUrls: string[]
    ): Promise<string | null> => {
      const result = await callNanoBanana3({
        prompt,
        imageUrls,
        aspectRatio,
        background,
        userSocialId: 'parallax-landing',
        meta: { assetKey, background },
      });
      if (result.source !== 'protalk' || result.error || !result.imageUrl) {
        failed.push({ assetKey, error: result.error || 'Модель генерации не вернула изображение.' });
        return null;
      }
      const stored = await mirrorRemoteImageToStorage({
        sourceUrl: result.imageUrl,
        filenamePrefix: `siims-${assetKey}`,
        targetTable: 'siims_wardrobe_items',
        targetColumn: 'image_url',
        preferredFormat: ext,
      });
      await dbRepository.upsertAsset({
        assetKey,
        filename: `${assetKey}.${ext}`,
        url: stored.url,
        localPath: '',
      });
      generated.push({ assetKey, url: stored.url });
      return stored.url;
    };

    const existingAssets = await dbRepository.getAssetUrlMap();
    const shouldRegenerateBase = req.body?.regenerateBase === true;
    const baseUrl =
      !shouldRegenerateBase && existingAssets.parallaxModelBase
        ? existingAssets.parallaxModelBase
        : await saveLayer(
            'parallaxModelBase',
            'png',
            'Full-length studio cutout photograph of ONE realistic 26-year-old European woman, full head and bare feet visible, standing straight facing camera symmetrically, arms relaxed slightly away from waist and hips. Softly wavy light-chestnut hair, hazel eyes, natural skin. Wearing a modest, tasteful, completely opaque seamless matte warm-taupe athletic bodysuit (unitard covering torso and thighs cleanly, sleeveless). Completely transparent background, ZERO shadows, ZERO floor, ZERO props, NO text.',
            '3:4',
            'transparent',
            []
          );

    const refs = baseUrl ? [baseUrl] : [];
    const outfitSpecs = [
      {
        key: 'parallaxDressChampagne',
        prompt:
          'Ghost mannequin invisible dress overlay aligned to the EXACT pixel position, shoulder height, bust, waist, and hip proportions of the woman in the reference photo. Show ONLY the floating dress — remove head, neck, arms, legs, feet, and bodysuit completely. Luxury couture warm champagne-gold silk jacquard midi wrap dress with wide cap sleeves, cinched waist with gold buckle belt, pleated A-line skirt ending below knees. Completely transparent background, ZERO mannequin, ZERO shadows, NO text.',
      },
      {
        key: 'parallaxDressSapphire',
        prompt:
          'Ghost mannequin invisible dress overlay aligned to the EXACT pixel position, shoulder height, bust, waist, and hip proportions of the woman in the reference photo. Show ONLY the floating garment — remove head, neck, arms, legs, feet, and bodysuit completely. Haute-couture deep royal sapphire tailored double-breasted blazer coat-dress with long sleeves, notched lapels, brushed-gold buttons, thin belted waist, midi skirt ending below knees. Completely transparent background, ZERO mannequin, ZERO shadows, NO text.',
      },
      {
        key: 'parallaxDressEvening',
        prompt:
          'Ghost mannequin invisible dress overlay aligned to the EXACT pixel position, shoulder height, bust, waist, and hip proportions of the woman in the reference photo. Show ONLY the floating gown — remove head, neck, arms, legs, feet, and bodysuit completely. Breathtaking floor-length midnight royal sapphire satin evening gown with wide embroidered shoulder straps, sculpted bodice, intricate golden Russian filigree embroidery at neckline and waist, flowing ankle-length pleated skirt. Completely transparent background, ZERO mannequin, ZERO shadows, NO text.',
      },
    ];

    for (const spec of outfitSpecs) {
      await saveLayer(spec.key, 'png', spec.prompt, '3:4', 'transparent', refs);
    }

    res.json({
      generated,
      failed,
      assets: await dbRepository.listAssets(),
    });
  } catch (err) {
    console.error('Ошибка генерации 2.5D-слоев лендинга:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Не удалось сгенерировать слои.' });
  }
});

adminRouter.patch('/assets/:key', async (req, res) => {
  try {
    const assetKey = sanitizeText(req.params.key, 64).replace(/[^a-zA-Z0-9_-]/g, '');
    const url = sanitizeText(req.body?.url, 1000);
    const isLocalAsset = url.startsWith('/src/assets/');
    if (!assetKey || (!isLocalAsset && !isSafeImageUrl(url))) {
      res.status(400).json({ error: 'Укажите корректный URL изображения.' });
      return;
    }
    const all = await dbRepository.listAssets();
    const existing = all.find((a) => a.assetKey === assetKey);
    const updated = await dbRepository.upsertAsset({
      assetKey,
      filename: existing?.filename || `${assetKey}.png`,
      url,
      localPath: existing?.localPath || '',
    });
    res.json({ asset: updated });
  } catch (err) {
    console.error('Ошибка обновления ссылки на изображение:', err);
    res.status(500).json({ error: 'Не удалось обновить изображение.' });
  }
});

adminRouter.delete('/assets/:key', async (req, res) => {
  try {
    const assetKey = sanitizeText(req.params.key, 64).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!assetKey) {
      res.status(400).json({ error: 'Некорректный ключ изображения.' });
      return;
    }
    const removed = await dbRepository.deleteAsset(assetKey);
    if (!removed) {
      res.status(404).json({ error: 'Изображение не найдено в базе данных.' });
      return;
    }
    res.json({ ok: true, assetKey });
  } catch (err) {
    console.error('Ошибка удаления изображения:', err);
    res.status(500).json({ error: 'Не удалось удалить изображение из базы данных.' });
  }
});

adminRouter.post('/test-bot', async (req, res) => {
  try {
    const message = sanitizeText(req.body?.message, 300) || 'Привет! Это тестовый пинг из панели администратора Siims.';
    const chatId = generateGuestChatId();
    const result = await askStylistAssistant({
      message,
      items: [],
      botChatId: chatId,
      userSocialId: 'system-admin',
      isGuest: true,
    });
    res.json(result);
  } catch (err) {
    console.error('Ошибка теста бота:', err);
    res.status(500).json({ error: 'Не удалось выполнить тестовый запрос к боту.' });
  }
});
