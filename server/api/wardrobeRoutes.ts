import { Router } from 'express';
import { dbRepository, isDatabasePersistent } from '../db/postgresClient.ts';
import { economyRepo } from '../db/economyRepo.ts';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.ts';
import { resolveImageForPersistence } from '../services/fileStorageService.ts';
import { recognizeWardrobeImage } from '../services/protalkService.ts';
import { beautyRepo } from '../services/beauty/beautyRepo.ts';
import { isSafeImageUrl, isValidCategory, sanitizeText } from '../utils/validators.ts';

export const wardrobeRouter = Router();

wardrobeRouter.use(requireAuth);

wardrobeRouter.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const [items, dailyUsage] = await Promise.all([
      dbRepository.listWardrobeItems(req.authUser!.id),
      economyRepo.getDailyUsage(req.authUser!.id),
    ]);
    res.json({ items, dailyUsage });
  } catch (err) {
    console.error('Ошибка загрузки гардероба:', err);
    res.status(500).json({ error: 'Не удалось загрузить гардероб.' });
  }
});

wardrobeRouter.get('/gallery', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.authUser!.id;
    const [wardrobeItems, looks, beautyReports] = await Promise.all([
      dbRepository.listWardrobeItems(userId),
      dbRepository.listLooks(userId),
      beautyRepo.listReports(userId),
    ]);

    const seen = new Set<string>();
    const items: Array<{
      id: string;
      sourceType: 'wardrobe' | 'portrait' | 'look' | 'beauty_selfie' | 'beauty_poster';
      title: string;
      subtitle: string;
      url: string;
      createdAt: string;
      isPng: boolean;
    }> = [];

    const push = (entry: (typeof items)[number]) => {
      const url = (entry.url || '').trim();
      if (!url || !/^https?:\/\//i.test(url) || seen.has(url)) return;
      seen.add(url);
      items.push({ ...entry, url, isPng: /\.png(\?|$)/i.test(url) });
    };

    for (const item of wardrobeItems) {
      push({
        id: `wardrobe-${item.id}`,
        sourceType: item.category === 'portrait' ? 'portrait' : 'wardrobe',
        title: item.title,
        subtitle: item.category === 'portrait' ? 'Портретное фото' : `Гардероб · ${item.category}`,
        url: item.imageUrl,
        createdAt: item.createdAt,
        isPng: false,
      });
    }

    for (const look of looks) {
      push({
        id: `look-${look.id}`,
        sourceType: 'look',
        title: look.title,
        subtitle: look.occasion ? `Образ · ${look.occasion}` : 'Готовый образ',
        url: look.resultImageUrl,
        createdAt: look.createdAt,
        isPng: false,
      });
    }

    for (const report of beautyReports) {
      if (report.posterImageUrl) {
        push({
          id: `beauty-poster-${report.id}`,
          sourceType: 'beauty_poster',
          title: `${report.title} (постер)`,
          subtitle: 'Паспорт стиля · постер',
          url: report.posterImageUrl,
          createdAt: report.createdAt,
          isPng: false,
        });
      }
      if (report.selfieUrl) {
        push({
          id: `beauty-selfie-${report.id}`,
          sourceType: 'beauty_selfie',
          title: report.title,
          subtitle: 'Паспорт стиля · селфи',
          url: report.selfieUrl,
          createdAt: report.createdAt,
          isPng: false,
        });
      }
    }

    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ items });
  } catch (err) {
    console.error('Ошибка загрузки личной галереи:', err);
    res.status(500).json({ error: 'Не удалось загрузить вашу галерею изображений.' });
  }
});

wardrobeRouter.post('/', async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  let charge: Awaited<ReturnType<typeof economyRepo.consumeRecognition>> | null = null;
  let refunded = false;

  const refundUpload = async (reason: string) => {
    if (charge && charge.ok && !refunded) {
      refunded = true;
      await economyRepo.refundRecognition(user.id, user.uid, charge.usedFree, reason);
    }
  };

  try {
    const title = sanitizeText(req.body?.title, 80);
    const category = req.body?.category;
    const rawImageUrl = req.body?.imageUrl;
    const color = sanitizeText(req.body?.color, 40);
    const season = sanitizeText(req.body?.season, 30) || 'Всесезонный';
    const brand = sanitizeText(req.body?.brand, 60);
    const autoRecognize = req.body?.autoRecognize !== false;

    if (!title) {
      res.status(400).json({ error: 'Введите название вещи, аксессуара или портрета.' });
      return;
    }
    if (!isValidCategory(category)) {
      res.status(400).json({ error: 'Выберите корректную категорию.' });
      return;
    }
    if (!isSafeImageUrl(rawImageUrl)) {
      res.status(400).json({ error: 'Загрузите изображение в формате PNG, JPEG или WebP до 4 МБ.' });
      return;
    }

    // EVERY upload (wardrobe item OR personal portrait photo) uses the shared daily free uploads quota (10/day at 01:00 MSK), then 1 Iirka
    const label = category === 'portrait' ? 'Загрузка портретного фото' : 'Загрузка предмета гардероба';
    charge = await economyRepo.consumeRecognition(
      user.id,
      user.uid,
      `${label} «${title}»`
    );
    if (!charge.ok) {
      const dailyUsage = await economyRepo.getDailyUsage(user.id);
      res.status(402).json({
        error:
          'Бесплатные загрузки на сегодня и ИИрки закончились. Дождитесь обновления лимитов в 01:00 МСК или пополните баланс.',
        balanceIirki: charge.balanceAfter,
        dailyUsage,
      });
      return;
    }

    const storedImage = await resolveImageForPersistence({
      imageUrl: rawImageUrl,
      filenamePrefix: category === 'portrait' ? `portrait-${user.uid}` : `wardrobe-${category}`,
      targetTable: 'siims_wardrobe_items',
      targetColumn: 'image_url',
      dbActive: isDatabasePersistent(),
    });

    let aiDescription = sanitizeText(req.body?.aiDescription, 400);
    let aiTags: string[] = Array.isArray(req.body?.aiTags)
      ? req.body.aiTags.map((t: unknown) => sanitizeText(t, 24)).filter(Boolean).slice(0, 6)
      : [];
    let resolvedColor = color;
    let resolvedBrand = brand;
    let recognitionSource: 'protalk' | 'preview' = 'preview';
    let recognitionError = '';

    if (autoRecognize) {
      const rec = await recognizeWardrobeImage({
        title,
        category,
        imageUrl: storedImage.url,
        botChatId: user.uid,
        userSocialId: user.uid,
      });
      if (rec.error) {
        await refundUpload(rec.error);
        recognitionError = rec.error;
      } else {
        resolvedColor = resolvedColor || rec.color;
        resolvedBrand = resolvedBrand || rec.brand;
        aiDescription = aiDescription || rec.aiDescription;
        aiTags = aiTags.length ? aiTags : rec.aiTags;
        recognitionSource = rec.source;
      }
    }

    const created = await dbRepository.createWardrobeItem({
      userId: user.id,
      title,
      category,
      imageUrl: storedImage.url,
      color: resolvedColor,
      season,
      brand: resolvedBrand,
      aiDescription,
      aiTags,
      recognitionSource,
    });

    const [balanceIirki, dailyUsage] = await Promise.all([
      economyRepo.getBalance(user.id),
      economyRepo.getDailyUsage(user.id),
    ]);

    res.status(201).json({
      item: created,
      balanceIirki,
      dailyUsage,
      usedFree: charge.usedFree,
      chargedAmount: recognitionError ? 0 : charge.chargedAmount,
      recognitionError: recognitionError || undefined,
    });
  } catch (err) {
    console.error('Ошибка добавления элемента:', err);
    await refundUpload(err instanceof Error ? err.message : 'Ошибка загрузки файла');
    res.status(500).json({ error: err instanceof Error ? err.message : 'Не удалось сохранить элемент в гардероб.' });
  }
});

wardrobeRouter.patch('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeText(req.params.id, 64);
    const patch: Record<string, unknown> = {};
    if (req.body?.title !== undefined) patch.title = sanitizeText(req.body.title, 80);
    if (req.body?.category !== undefined && isValidCategory(req.body.category)) patch.category = req.body.category;
    if (req.body?.color !== undefined) patch.color = sanitizeText(req.body.color, 40);
    if (req.body?.season !== undefined) patch.season = sanitizeText(req.body.season, 30);
    if (req.body?.brand !== undefined) patch.brand = sanitizeText(req.body.brand, 60);
    if (req.body?.aiDescription !== undefined) patch.aiDescription = sanitizeText(req.body.aiDescription, 400);

    const updated = await dbRepository.updateWardrobeItem(req.authUser!.id, id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Элемент гардероба не найден.' });
      return;
    }
    res.json({ item: updated });
  } catch (err) {
    console.error('Ошибка редактирования вещи:', err);
    res.status(500).json({ error: 'Не удалось обновить элемент.' });
  }
});

wardrobeRouter.post('/:id/recognize', async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const id = sanitizeText(req.params.id, 64);
    const allItems = await dbRepository.listWardrobeItems(user.id);
    const item = allItems.find((i) => i.id === id);
    if (!item) {
      res.status(404).json({ error: 'Элемент гардероба не найден.' });
      return;
    }

    const charge = await economyRepo.consumeRecognition(
      user.id,
      user.uid,
      `ИИ-описание «${item.title}»`
    );
    if (!charge.ok) {
      const dailyUsage = await economyRepo.getDailyUsage(user.id);
      res.status(402).json({
        error:
          'Бесплатный дневной лимит и ИИрки закончились. Дождитесь обновления в 01:00 МСК или пополните баланс.',
        balanceIirki: charge.balanceAfter,
        dailyUsage,
      });
      return;
    }

    const rec = await recognizeWardrobeImage({
      title: item.title,
      category: item.category,
      imageUrl: item.imageUrl,
      botChatId: user.uid,
      userSocialId: user.uid,
    });

    if (rec.error) {
      await economyRepo.refundRecognition(user.id, user.uid, charge.usedFree, rec.error);
      const [balanceIirki, dailyUsage] = await Promise.all([
        economyRepo.getBalance(user.id),
        economyRepo.getDailyUsage(user.id),
      ]);
      res.status(422).json({ error: rec.error, balanceIirki, dailyUsage });
      return;
    }

    const updated = await dbRepository.updateWardrobeItem(user.id, id, {
      color: rec.color,
      season: rec.season,
      brand: rec.brand,
      aiDescription: rec.aiDescription,
      aiTags: rec.aiTags,
      recognitionSource: rec.source,
    });

    const [balanceIirki, dailyUsage] = await Promise.all([
      economyRepo.getBalance(user.id),
      economyRepo.getDailyUsage(user.id),
    ]);

    res.json({
      item: updated,
      balanceIirki,
      dailyUsage,
      usedFree: charge.usedFree,
      chargedAmount: charge.chargedAmount,
    });
  } catch (err) {
    console.error('Ошибка распознавания:', err);
    res.status(500).json({ error: 'Не удалось запустить распознавание.' });
  }
});

wardrobeRouter.delete('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeText(req.params.id, 64);
    const removed = await dbRepository.deleteWardrobeItem(req.authUser!.id, id);
    if (!removed) {
      res.status(404).json({ error: 'Элемент не найден.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Ошибка удаления:', err);
    res.status(500).json({ error: 'Не удалось удалить элемент.' });
  }
});
