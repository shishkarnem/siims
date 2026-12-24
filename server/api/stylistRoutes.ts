import { Router } from 'express';
import {
  BANANA_ASPECT_RATIOS,
  IIRKI_BEAUTY_ANALYSIS_COST,
  IIRKI_STYLIST_COST,
  type BananaAspectRatio,
} from '../config/constants.ts';
import { dbRepository, isDatabasePersistent } from '../db/postgresClient.ts';
import { economyRepo } from '../db/economyRepo.ts';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../services/authService.ts';
import { resolveImageForPersistence } from '../services/fileStorageService.ts';
import { askStylistAssistant } from '../services/protalkService.ts';
import { beautyRepo } from '../services/beauty/beautyRepo.ts';
import {
  generateVisualStylePoster,
  runVisualStyleAnalysis,
} from '../services/beauty/beautyAnalysisService.ts';
import type { BeautyIntakeAnswers } from '../services/beauty/beautyTypes.ts';
import { generateGuestChatId } from '../utils/crypto.ts';
import { isSafeImageUrl, sanitizeText } from '../utils/validators.ts';

export const stylistRouter = Router();

stylistRouter.post('/ask', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const message = sanitizeText(req.body?.message, 600);
    if (!message) {
      res.status(400).json({ error: 'Напишите вопрос для ИИ-стилиста.' });
      return;
    }

    const user = req.authUser;
    if (user) {
      const charge = await economyRepo.adjustBalance({
        userId: user.id,
        uid: user.uid,
        amount: -IIRKI_STYLIST_COST,
        txType: 'stylist_message',
        description: 'Сообщение ИИ-стилисту',
      });
      if (!charge.ok) {
        res.status(402).json({
          error: charge.error || 'Недостаточно ИИрок для обращения к стилисту.',
          balanceIirki: charge.balanceAfter,
        });
        return;
      }

      const items = await dbRepository.listWardrobeItems(user.id);
      const answer = await askStylistAssistant({
        message,
        items,
        botChatId: user.uid,
        userSocialId: user.uid,
        isGuest: false,
      });

      if (answer.error) {
        const refunded = await economyRepo.adjustBalance({
          userId: user.id,
          uid: user.uid,
          amount: IIRKI_STYLIST_COST,
          txType: 'admin_adjust',
          description: `Возврат за ошибку ИИ-стилиста: ${answer.error.slice(0, 120)}`,
        });
        res.status(422).json({
          error: answer.error,
          balanceIirki: refunded.balanceAfter,
        });
        return;
      }

      res.json({
        ...answer,
        balanceIirki: charge.balanceAfter,
        chargedAmount: IIRKI_STYLIST_COST,
      });
      return;
    }

    const rawGuestId = sanitizeText(req.body?.guestChatId, 16);
    const guestChatId = /^siims\d{4}$/.test(rawGuestId) ? rawGuestId : generateGuestChatId();
    const answer = await askStylistAssistant({
      message,
      items: [],
      botChatId: guestChatId,
      userSocialId: guestChatId,
      isGuest: true,
    });
    res.json(answer);
  } catch (err) {
    console.error('Ошибка ИИ-стилиста:', err);
    res.status(500).json({ error: 'Не удалось получить ответ ИИ-стилиста.' });
  }
});

function sanitizeIntake(raw: unknown): BeautyIntakeAnswers {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const pc = o.photoChecklist && typeof o.photoChecklist === 'object'
    ? (o.photoChecklist as Record<string, unknown>)
    : {};
  const hair = o.hair && typeof o.hair === 'object' ? (o.hair as Record<string, unknown>) : {};
  const skin = o.skin && typeof o.skin === 'object' ? (o.skin as Record<string, unknown>) : {};
  return {
    photoChecklist: {
      frontFace: pc.frontFace !== false,
      daylight: pc.daylight !== false,
      noFilters: pc.noFilters !== false,
      neutralWhiteBalance: pc.neutralWhiteBalance !== false,
    },
    hair: {
      density: sanitizeText(hair.density, 120),
      texture: sanitizeText(hair.texture, 120),
      naturalStyling: sanitizeText(hair.naturalStyling, 160),
    },
    skin: {
      tightness: sanitizeText(skin.tightness, 160),
      oilShine: sanitizeText(skin.oilShine, 160),
      sensitivity: sanitizeText(skin.sensitivity, 160),
      acneOrPigmentation: sanitizeText(skin.acneOrPigmentation, 160),
      allergiesOrTreatment: sanitizeText(skin.allergiesOrTreatment, 200),
    },
  };
}

function parseAspectRatio(raw: unknown): BananaAspectRatio {
  const s = sanitizeText(raw, 10);
  return (BANANA_ASPECT_RATIOS as readonly string[]).includes(s) ? (s as BananaAspectRatio) : '3:4';
}

stylistRouter.get('/beauty-reports', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const [reports, balanceIirki] = await Promise.all([
      beautyRepo.listReports(req.authUser!.id),
      economyRepo.getBalance(req.authUser!.id),
    ]);
    res.json({ reports, balanceIirki });
  } catch (err) {
    console.error('Ошибка загрузки паспортов стиля:', err);
    res.status(500).json({ error: 'Не удалось загрузить сохранённые бьюти-разборы.' });
  }
});

stylistRouter.post('/beauty-analysis', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  let charged = false;

  const refundIfCharged = async (reason: string): Promise<number> => {
    if (!charged) return economyRepo.getBalance(user.id);
    charged = false;
    const refunded = await economyRepo.adjustBalance({
      userId: user.id,
      uid: user.uid,
      amount: IIRKI_BEAUTY_ANALYSIS_COST,
      txType: 'generation_refund',
      description: `Возврат за бьюти-разбор: ${reason.slice(0, 110)}`,
    });
    return refunded.balanceAfter;
  };

  try {
    const title = sanitizeText(req.body?.title, 90) || 'Паспорт визуального стиля';
    const rawSelfie = req.body?.selfieUrl;
    if (!isSafeImageUrl(rawSelfie)) {
      res.status(400).json({ error: 'Загрузите или выберите подходящее селфи в анфас.' });
      return;
    }

    const withPoster = req.body?.withPoster !== false;
    const aspectRatio = parseAspectRatio(req.body?.aspectRatio);
    const intake = sanitizeIntake(req.body?.intakeAnswers);

    const charge = await economyRepo.adjustBalance({
      userId: user.id,
      uid: user.uid,
      amount: -IIRKI_BEAUTY_ANALYSIS_COST,
      txType: 'generation_charge',
      description: `Визуальный стиль и бьюти-разбор${withPoster ? ' + постер' : ''}`,
    });
    if (!charge.ok) {
      res.status(402).json({
        error: charge.error || `Недостаточно ИИрок (нужно ${IIRKI_BEAUTY_ANALYSIS_COST} ИИрок).`,
        balanceIirki: charge.balanceAfter,
      });
      return;
    }
    charged = true;

    const storedSelfie = await resolveImageForPersistence({
      imageUrl: rawSelfie,
      filenamePrefix: `beauty-selfie-${user.id}`,
      targetTable: 'siims_looks',
      targetColumn: 'avatar_url',
      dbActive: isDatabasePersistent(),
    });

    const analysis = await runVisualStyleAnalysis({
      selfieUrl: storedSelfie.url,
      intake,
      botChatId: user.uid,
      userSocialId: user.uid,
    });

    if (analysis.error) {
      const balanceAfter = await refundIfCharged(analysis.error);
      res.status(422).json({ error: analysis.error, balanceIirki: balanceAfter, refunded: true });
      return;
    }

    let posterImageUrl = '';
    if (withPoster && analysis.report.photoCheck.suitable) {
      const posterRes = await generateVisualStylePoster({
        selfieUrl: storedSelfie.url,
        report: analysis.report,
        aspectRatio,
        userSocialId: user.uid,
      });
      if (!posterRes.error && posterRes.posterImageUrl) {
        posterImageUrl = posterRes.posterImageUrl;
      }
    }

    const report = await beautyRepo.createReport({
      userId: user.id,
      title,
      selfieUrl: storedSelfie.url,
      posterImageUrl,
      intakeAnswers: intake,
      reportData: analysis.report,
      source: analysis.source,
      aspectRatio,
    });

    const balanceIirki = await economyRepo.getBalance(user.id);
    res.status(201).json({
      report,
      balanceIirki,
      chargedAmount: IIRKI_BEAUTY_ANALYSIS_COST,
    });
  } catch (err) {
    console.error('Ошибка создания паспорта стиля:', err);
    const msg = err instanceof Error ? err.message : 'Не удалось выполнить бьюти-разбор.';
    const balanceIirki = await refundIfCharged(msg);
    res.status(500).json({ error: msg, balanceIirki, refunded: true });
  }
});

stylistRouter.post('/beauty-reports/:id/poster', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  let charged = false;

  const refundIfCharged = async (reason: string): Promise<number> => {
    if (!charged) return economyRepo.getBalance(user.id);
    charged = false;
    const refunded = await economyRepo.adjustBalance({
      userId: user.id,
      uid: user.uid,
      amount: IIRKI_BEAUTY_ANALYSIS_COST,
      txType: 'generation_refund',
      description: `Возврат за постер стиля: ${reason.slice(0, 110)}`,
    });
    return refunded.balanceAfter;
  };

  try {
    const id = sanitizeText(req.params.id, 64);
    const existing = await beautyRepo.getReportById(user.id, id);
    if (!existing) {
      res.status(404).json({ error: 'Бьюти-разбор не найден.' });
      return;
    }

    const aspectRatio = parseAspectRatio(req.body?.aspectRatio || existing.aspectRatio);
    const charge = await economyRepo.adjustBalance({
      userId: user.id,
      uid: user.uid,
      amount: -IIRKI_BEAUTY_ANALYSIS_COST,
      txType: 'generation_charge',
      description: `Генерация постера стиля «${existing.title}»`,
    });
    if (!charge.ok) {
      res.status(402).json({
        error: charge.error || `Недостаточно ИИрок (нужно ${IIRKI_BEAUTY_ANALYSIS_COST} ИИрок).`,
        balanceIirki: charge.balanceAfter,
      });
      return;
    }
    charged = true;

    const posterRes = await generateVisualStylePoster({
      selfieUrl: existing.selfieUrl,
      report: existing.reportData,
      aspectRatio,
      userSocialId: user.uid,
    });
    if (posterRes.error || !posterRes.posterImageUrl) {
      const msg = posterRes.error || 'Не удалось сгенерировать постер.';
      const balanceIirki = await refundIfCharged(msg);
      res.status(422).json({ error: msg, balanceIirki, refunded: true });
      return;
    }

    const updated = await beautyRepo.updatePosterUrl(user.id, id, posterRes.posterImageUrl);
    const balanceIirki = await economyRepo.getBalance(user.id);
    res.json({ report: updated, balanceIirki, chargedAmount: IIRKI_BEAUTY_ANALYSIS_COST });
  } catch (err) {
    console.error('Ошибка генерации постера стиля:', err);
    const msg = err instanceof Error ? err.message : 'Не удалось создать постер стиля.';
    const balanceIirki = await refundIfCharged(msg);
    res.status(500).json({ error: msg, balanceIirki, refunded: true });
  }
});

stylistRouter.delete('/beauty-reports/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const id = sanitizeText(req.params.id, 64);
    const ok = await beautyRepo.deleteReport(req.authUser!.id, id);
    if (!ok) {
      res.status(404).json({ error: 'Бьюти-разбор не найден.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Ошибка удаления бьюти-разбора:', err);
    res.status(500).json({ error: 'Не удалось удалить бьюти-разбор.' });
  }
});
