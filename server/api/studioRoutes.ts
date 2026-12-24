import { Router } from 'express';
import { IIRKI_COLLAGE_COST } from '../config/constants.ts';
import { dbRepository, isDatabasePersistent } from '../db/postgresClient.ts';
import { economyRepo } from '../db/economyRepo.ts';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.ts';
import { resolveImageForPersistence } from '../services/fileStorageService.ts';
import {
  generateVirtualTryOn,
  selectWardrobeCollage,
  type BananaGenerationOptions,
} from '../services/protalkService.ts';
import { isSafeImageUrl, sanitizeText } from '../utils/validators.ts';

export const studioRouter = Router();

studioRouter.use(requireAuth);

studioRouter.get('/looks', async (req: AuthenticatedRequest, res) => {
  try {
    const [looks, dailyUsage, balanceIirki] = await Promise.all([
      dbRepository.listLooks(req.authUser!.id),
      economyRepo.getDailyUsage(req.authUser!.id),
      economyRepo.getBalance(req.authUser!.id),
    ]);
    res.json({ looks, dailyUsage, balanceIirki });
  } catch (err) {
    console.error('Ошибка загрузки образов:', err);
    res.status(500).json({ error: 'Не удалось загрузить сохраненные образы.' });
  }
});

/**
 * Step 1: AI picks matching wardrobe items to form an editable collage board (1 Iirka).
 */
studioRouter.post('/select-collage', async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const occasion = sanitizeText(req.body?.occasion, 80) || 'Повседневный выход';
    const wish = sanitizeText(req.body?.wish, 300);

    const userItems = await dbRepository.listWardrobeItems(user.id);
    if (userItems.length === 0) {
      res.status(400).json({ error: 'Добавьте хотя бы одну вещь в гардероб для подбора коллажа.' });
      return;
    }

    const charge = await economyRepo.adjustBalance({
      userId: user.id,
      uid: user.uid,
      amount: -IIRKI_COLLAGE_COST,
      txType: 'collage_selection',
      description: `Подбор коллажа: ${occasion}`,
    });
    if (!charge.ok) {
      res.status(402).json({
        error: charge.error || 'Недостаточно ИИрок для подбора коллажа.',
        balanceIirki: charge.balanceAfter,
      });
      return;
    }

    const selection = await selectWardrobeCollage({
      occasion,
      wish,
      items: userItems,
      botChatId: user.uid,
      userSocialId: user.uid,
    });

    if (selection.error) {
      const refunded = await economyRepo.adjustBalance({
        userId: user.id,
        uid: user.uid,
        amount: IIRKI_COLLAGE_COST,
        txType: 'admin_adjust',
        description: `Возврат за ошибку подбора коллажа: ${selection.error.slice(0, 120)}`,
      });
      res.status(422).json({
        error: selection.error,
        balanceIirki: refunded.balanceAfter,
      });
      return;
    }

    res.json({
      ...selection,
      balanceIirki: charge.balanceAfter,
      chargedAmount: IIRKI_COLLAGE_COST,
    });
  } catch (err) {
    console.error('Ошибка подбора коллажа:', err);
    res.status(500).json({ error: 'Не удалось подобрать вещи для коллажа.' });
  }
});

/**
 * Step 2: Generate final image via 829 (Nano Banana 3, strictly 1K) or classic bot.
 * Downloaded temporary AI URL is mirrored into permanent ProTalk Storage before DB save.
 */
studioRouter.post('/generate', async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  let charge: Awaited<ReturnType<typeof economyRepo.consumeGeneration>> | null = null;
  let refunded = false;

  const refundIfCharged = async (reason: string): Promise<number> => {
    if (charge && charge.ok && !refunded) {
      refunded = true;
      return economyRepo.refundGeneration(user.id, user.uid, charge.usedFree, reason);
    }
    return economyRepo.getBalance(user.id);
  };

  try {
    const title = sanitizeText(req.body?.title, 80) || 'Новый образ Siims';
    const occasion = sanitizeText(req.body?.occasion, 80) || 'Повседневный выход';
    const makeupNote = sanitizeText(req.body?.makeupNote, 160);
    const hairstyleNote = sanitizeText(req.body?.hairstyleNote, 160);
    const rawAvatar = req.body?.avatarUrl;
    const candidateAvatar = isSafeImageUrl(rawAvatar)
      ? rawAvatar
      : user.avatarUrl || '';

    const rawRequestedIds: string[] = Array.isArray(req.body?.itemIds)
      ? Array.from(
          new Set(req.body.itemIds.map((id: unknown) => sanitizeText(id, 64)).filter(Boolean))
        )
      : [];

    if (rawRequestedIds.length > 13) {
      res.status(400).json({
        error: 'Можно выбрать не более 13 предметов гардероба (1 фото себя + 13 предметов = максимум 14 референсов).',
      });
      return;
    }

    const userItems = await dbRepository.listWardrobeItems(user.id);
    const selectedItems = userItems
      .filter((item) => item.category !== 'portrait' && rawRequestedIds.includes(item.id))
      .slice(0, 13);

    if (selectedItems.length === 0) {
      res.status(400).json({ error: 'Выберите хотя бы одну вещь, макияж или прическу из гардероба.' });
      return;
    }

    const model: '829' | 'classic' = req.body?.model === 'classic' ? 'classic' : '829';
    const outputFormat: 'png' | 'jpg' = req.body?.outputFormat === 'png' ? 'png' : 'jpg';
    const background: 'transparent' | 'opaque' | 'auto' =
      outputFormat === 'png' || req.body?.background === 'transparent'
        ? 'transparent'
        : req.body?.background === 'auto'
          ? 'auto'
          : 'opaque';
    const accentStyleRaw = req.body?.accentStyle;
    const accentStyle: BananaGenerationOptions['accentStyle'] =
      accentStyleRaw === 'minimal' || accentStyleRaw === 'magazine' ? accentStyleRaw : 'gold_callouts';
    const blocksRaw = req.body?.collageBlocks && typeof req.body.collageBlocks === 'object'
      ? (req.body.collageBlocks as Record<string, unknown>)
      : {};
    const collageBlocks = {
      fullLook: blocksRaw.fullLook !== false,
      hairstyleProfile: Boolean(blocksRaw.hairstyleProfile),
      makeupBlock: Boolean(blocksRaw.makeupBlock),
      itemCallouts: blocksRaw.itemCallouts !== false,
      beautyInfographic: Boolean(blocksRaw.beautyInfographic),
      posterTitle: Boolean(blocksRaw.posterTitle),
    };
    const aspectRatio = sanitizeText(req.body?.aspectRatio, 10) || '4:5';

    charge = await economyRepo.consumeGeneration(
      user.id,
      user.uid,
      `Генерация образа «${title}» (${model === '829' ? 'основная, 1K' : 'классическая'})`
    );
    if (!charge.ok) {
      const dailyUsage = await economyRepo.getDailyUsage(user.id);
      res.status(402).json({
        error: charge.error || 'Недостаточно ИИрок для генерации (нужно 10 ИИрок или бесплатная попытка в 01:00 МСК).',
        balanceIirki: charge.balanceAfter,
        dailyUsage,
      });
      return;
    }

    const storedAvatar = await resolveImageForPersistence({
      imageUrl: candidateAvatar,
      filenamePrefix: `tryon-avatar-${user.id}`,
      targetTable: 'siims_looks',
      targetColumn: 'avatar_url',
      dbActive: isDatabasePersistent(),
    });

    const generated = await generateVirtualTryOn({
      title,
      occasion,
      avatarUrl: storedAvatar.url,
      items: selectedItems,
      makeupNote,
      hairstyleNote,
      botChatId: user.uid,
      userSocialId: user.uid,
      options: {
        model,
        aspectRatio,
        background,
        outputFormat,
        accentStyle,
        collageBlocks,
      },
    });

    if (generated.error || !generated.resultImageUrl) {
      const errorMsg = generated.error || 'Не удалось сгенерировать изображение.';
      const balanceAfterRefund = await refundIfCharged(errorMsg);
      const dailyUsage = await economyRepo.getDailyUsage(user.id);
      res.status(422).json({
        error: errorMsg,
        refunded: true,
        usedFree: charge.usedFree,
        balanceIirki: balanceAfterRefund,
        dailyUsage,
      });
      return;
    }

    const created = await dbRepository.createLook({
      userId: user.id,
      title,
      occasion,
      avatarUrl: storedAvatar.url,
      itemIds: selectedItems.map((i) => i.id),
      makeupNote,
      hairstyleNote,
      resultImageUrl: generated.resultImageUrl,
      stylistSummary: generated.stylistSummary,
      generationSource: generated.source,
      aiModel: generated.aiModel,
      aspectRatio: generated.aspectRatio,
      backgroundMode: generated.backgroundMode,
      outputFormat: generated.outputFormat,
      collageConfig: { accentStyle, collageBlocks, model },
      taskId: generated.taskId,
    });

    const [balanceIirki, dailyUsage] = await Promise.all([
      economyRepo.getBalance(user.id),
      economyRepo.getDailyUsage(user.id),
    ]);

    res.status(201).json({
      look: created,
      balanceIirki,
      dailyUsage,
      usedFree: charge.usedFree,
      chargedAmount: charge.chargedAmount,
    });
  } catch (err) {
    console.error('Ошибка генерации образа:', err);
    const errorMsg = err instanceof Error ? err.message : 'Не удалось сгенерировать примерку.';
    const balanceAfterRefund = await refundIfCharged(errorMsg);
    const dailyUsage = await economyRepo.getDailyUsage(user.id);
    res.status(500).json({
      error: errorMsg,
      refunded: Boolean(charge?.ok),
      balanceIirki: balanceAfterRefund,
      dailyUsage,
    });
  }
});

studioRouter.delete('/looks/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeText(req.params.id, 64);
    const removed = await dbRepository.deleteLook(req.authUser!.id, id);
    if (!removed) {
      res.status(404).json({ error: 'Образ не найден.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Ошибка удаления образа:', err);
    res.status(500).json({ error: 'Не удалось удалить образ.' });
  }
});
