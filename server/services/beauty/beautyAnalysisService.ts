import { BANANA_MODEL_ID, type BananaAspectRatio } from '../../config/constants.ts';
import { DEFAULT_PROMPTS } from '../../db/postgresSchema.ts';
import { dbRepository, isDatabasePersistent } from '../../db/postgresClient.ts';
import { mirrorRemoteImageToStorage, resolveImageForPersistence } from '../fileStorageService.ts';
import { callNanoBanana3, callProTalkBotAsync } from '../protalkService.ts';
import type { BeautyAnalysisReport, BeautyIntakeAnswers } from './beautyTypes.ts';

function extractJson(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function resolveBeautyPrompt(slug: string, vars: Record<string, string>): Promise<string> {
  const fromDb = await dbRepository.getPromptBySlug(slug);
  const fallback = DEFAULT_PROMPTS.find((p) => p.slug === slug)?.promptTemplate || '';
  let tpl = fromDb?.promptTemplate || fallback;
  for (const [k, v] of Object.entries(vars)) {
    tpl = tpl.replaceAll(`{{${k}}}`, v);
  }
  return tpl;
}

function buildFallbackReport(intake: BeautyIntakeAnswers): BeautyAnalysisReport {
  const c = intake.photoChecklist;
  const allChecksOk = c.frontFace && c.daylight && c.noFilters && c.neutralWhiteBalance;
  const missingTips: string[] = [];
  if (!c.frontFace) missingTips.push('Расположите лицо строго анфас на уровне глаз, без наклона головы.');
  if (!c.daylight) missingTips.push('Встаньте лицом к окну с мягким дневным светом без прямых солнечных лучей и ламп.');
  if (!c.noFilters) missingTips.push('Сделайте кадр без макияжа, тонирования, бьюти-масок и фильтров камеры.');
  if (!c.neutralWhiteBalance) missingTips.push('Выключите цветную подсветку и уберите жёсткие тени на щеках и под глазами.');

  const hasDermFlag =
    /акне|воспал|пигмент|аллерг|дермат|лечен|розацеа|экзем|да/i.test(
      `${intake.skin.acneOrPigmentation} ${intake.skin.allergiesOrTreatment} ${intake.skin.sensitivity}`
    );

  const hairQuestions: string[] = [];
  if (!intake.hair.density.trim()) hairQuestions.push('Какая у вас густота волос: тонкие, средние или густые?');
  if (!intake.hair.texture.trim()) hairQuestions.push('Какая естественная текстура: прямые, лёгкая волна или завиток?');
  if (!intake.hair.naturalStyling.trim()) hairQuestions.push('Как волосы ложатся без фена и брашинга?');

  return {
    photoCheck: {
      suitable: allChecksOk,
      verdict: allChecksOk
        ? 'Снимок соответствует базовым требованиям для предварительного разбора по свету, ракурсу и естественности.'
        : 'Для корректного анализа оттенков и черт лучше переснять селфи. Ниже — короткая инструкция, без выводов по текущему кадру.',
      retakeTips:
        missingTips.length > 0
          ? missingTips
          : [
              'Кадр готов к анализу. Финальный оттенок волос всегда сверяйте с колористом при дневном свете.',
            ],
    },
    baseline: {
      faceShape: 'Мягкий овал с плавной линией челюсти (предварительно)',
      hairColor: 'Натуральный русый / светло-каштановый (зависит от света на фото)',
      eyeColor: 'Серо-ореховый или светло-карий (требуется проверка вблизи)',
      contrastLevel: 'Средний, мягкий контраст между волосами, кожей и глазами',
      undertone: 'Нейтральный с мягким тёплым акцентом (предварительная оценка)',
      undertoneConfidence: 'средняя',
      cannotDetermine: [
        'Точная густота и пористость волос по длине',
        'Натуральная реакция кожи на солнце и уходовые средства',
        'Точный оттенок радужки и подтон кожи при разном освещении',
        'Наличие старых пигментов или окрашивания в глубине волоса',
      ],
    },
    hairColor: {
      recommended: [
        {
          name: 'Мягкий медово-русый',
          swatchHex: '#B68F5A',
          effect: 'Делает тон лица более свежим и мягко подсвечивает глаза.',
        },
        {
          name: 'Прохладный бежевый орех',
          swatchHex: '#8E7560',
          effect: 'Смягчает контраст и даёт аккуратную нейтральную глубину.',
        },
        {
          name: 'Тёплая карамель (мягкое бликование)',
          swatchHex: '#A66F42',
          effect: 'Добавляет объём у лица и визуальную лёгкость прядей.',
        },
        {
          name: 'Молочный шоколад без рыжины',
          swatchHex: '#6A4E42',
          effect: 'Усиливает выразительность глаз и делает силуэт собранным.',
        },
        {
          name: 'Шампань-беж у лица (контуринг)',
          swatchHex: '#CBB18D',
          effect: 'Освежает область скул и создаёт эффект естественного света.',
        },
      ],
      caution: [
        {
          group: 'Иссиня-чёрный и угольный',
          reason: 'Может усиливать резкость контраста и подчёркивать тени под глазами.',
        },
        {
          group: 'Неоново-рыжие и ярко-медные',
          reason: 'Способны спорить с нейтральным подтоном и добавлять лишнюю красноту коже.',
        },
        {
          group: 'Экстремально пепельный платиновый',
          reason: 'Часто даёт уставший серый оттенок лица при отсутствии дневного солнца.',
        },
      ],
      coloristNote:
        'Точную формулу красителя выбирает колорист вживую. Сначала проверьте оттенок на одной пряди или через виртуальную примерку в Siims, а итог оцените при дневном свете у окна.',
    },
    haircut: {
      options: [
        {
          lengthGroup: 'Короткая длина',
          title: 'Удлинённый текстурный боб',
          endPoint: 'На уровне подбородка или на 2 см ниже линии челюсти',
          rootVolume: 'Лёгкий естественный объём у корней без тяжёлого начёса',
          layersPartingBangs: 'Мягкие внутренние слои, боковой или слегка смещённый пробор, удлинённые пряди у лица вместо густой чёлки.',
        },
        {
          lengthGroup: 'Средняя длина',
          title: 'Воздушный каскад до ключиц',
          endPoint: 'По линии ключиц, с плавным обрамлением скул',
          rootVolume: 'Умеренный объём в теменной зоне для живого движения',
          layersPartingBangs: 'Ступенчатые лёгкие слои от подбородка, пробор по центру или лёгкое смещение, воздушная шторка.',
        },
        {
          lengthGroup: 'Длинная длина',
          title: 'Длинные мягкие волны со слоями',
          endPoint: 'Ниже лопаток на 5–8 см с чистым срезом',
          rootVolume: 'Деликатный прикорневой объём, чтобы длина не утяжеляла контур',
          layersPartingBangs: 'Деликатный контур у лица от середины скулы, классический пробор, удлинённые пряди на две стороны.',
        },
      ],
      clarifyingQuestions:
        hairQuestions.length > 0
          ? hairQuestions
          : [
              'Учтены ваши ответы о волосах — перед стрижкой покажите мастеру выбранную длину и обсудите укладку без стайлинга.',
            ],
    },
    browsAndMakeup: {
      browShape:
        'Мягкий натуральный излом без тонкой ниточки и резкого графичного начала: слегка прочесать волоски вверх и по диагонали, заполняя только пустоты оттенком на полтона светлее корней.',
      blushPlacement:
        'Наносите румяна на верхнюю часть яблочек щёк с мягкой растушёвкой к вискам — это сохраняет естественную свежесть и деликатно приподнимает линию скул.',
      dayPalette: {
        mood: 'Спокойная дневная палитра',
        lipstick: 'Припылённая роза, мягкий персиково-нюдовый бальзам',
        lipstickHex: '#C58682',
        blush: 'Нейтральный розово-бежевый или деликатный абрикос',
        blushHex: '#D89E96',
        eyeshadow: 'Шампань, тауп и матовый какао во внешнем уголке',
        eyeshadowHex: '#A68E7F',
      },
      eveningPalette: {
        mood: 'Выразительная вечерняя палитра',
        lipstick: 'Приглушённый ягодный или благородный сатиновый терракот',
        lipstickHex: '#8E4352',
        blush: 'Тёплый сливово-розовый с тонким сатиновым сиянием',
        blushHex: '#B66F79',
        eyeshadow: 'Бронза, глубокий эспрессо и мерцающее античное золото',
        eyeshadowHex: '#7A5B44',
      },
      noBrandsNote:
        'Рекомендации даны по семействам оттенков без привязки к конкретным брендам — вы можете выбирать средства в любом привычном ценовом сегменте.',
    },
    basicCare: {
      questions: [
        'Бывает ли ощущение стянутости кожи сразу после умывания?',
        'Появляется ли заметный жирный блеск в течение дня и в каких зонах?',
        'Есть ли чувствительность, покраснения или реакция на холод и воду?',
        'Беспокоят ли высыпания (акне) или устойчивая пигментация?',
        'Есть ли аллергии на косметику или текущее лечение у дерматолога?',
      ],
      routine: {
        cleansing: 'Мягкое очищение без жёстких ПАВ и скрабов утром и вечером (тёплая, не горячая вода).',
        hydration: 'Лёгкое базовое увлажнение по комфортным ощущениям без резких отдушек.',
        spf: 'Ежедневная защита SPF 30+ в дневное время, особенно при активном солнце.',
      },
      patchTestNote:
        'Перед вводом любого нового средства делайте пробу на небольшом участке кожи (сгиб локтя или за ухом) и отслеживайте реакцию 24–48 часов.',
      dermatologistNote: hasDermFlag
        ? 'По вашим ответам заметны нюансы (чувствительность, высыпания, пигментация или лечение). Мы не назначаем активные средства и не ставим диагноз — лучше согласовать уход очно с врачом-дерматологом.'
        : 'Мы не определяем тип кожи и не ставим диагнозы по фотографии. Если появятся воспаления, стойкая пигментация, зуд или боль, обратитесь к дерматологу.',
    },
    photoLightAndAngles: {
      angles: [
        {
          title: 'Чистый дневной анфас',
          shotType: 'Крупный план (для бьюти-разбора и примерки)',
          phoneHeight: 'Ровно на уровне глаз, камера без широкоугольного искажения',
          windowLight: 'Лицом к окну с рассеянным светом, в 1–1,5 метрах от стекла',
          chinPosition: 'Слегка вперёд и на миллиметр вниз, плечи расслаблены',
          distance: 'Около 60–75 см (вытянутая рука или небольшой штатив)',
        },
        {
          title: 'Портрет три четверти',
          shotType: 'Портрет по плечи (самый универсальный ракурс)',
          phoneHeight: 'На уровне глаз или на 2–3 см выше',
          windowLight: 'Окно под углом 45° со стороны лица для мягкого объёма',
          chinPosition: 'Лёгкий поворот головы к свету на 15–20°, взгляд в объектив',
          distance: 'Около 90 см – 1,2 метра',
        },
        {
          title: 'Силуэтный кадр по пояс',
          shotType: 'Поясной портрет (для одежды, украшений и длины волос)',
          phoneHeight: 'На уровне груди или линии талии',
          windowLight: 'Фронтально-боковой свет из окна без жёсткой контровой тени',
          chinPosition: 'Прямо, шея вытянута, макушка тянется вверх',
          distance: '1,5–2 метра, чтобы избежать искажений пропорций',
        },
      ],
    },
    summaryTable: [
      {
        task: 'Проверка света и ракурса',
        recommendation: 'Анфас у окна без фильтров и цветных ламп',
        whyFits: 'Передаёт естественный подтон кожи и волос без искажений',
        checkInPerson: 'Сравнить кадры утром и в полдень',
      },
      {
        task: 'Оттенок волос',
        recommendation: 'Мягкий медово-русый, орех или шампань-беж',
        whyFits: 'Смягчает контраст и поддерживает свежесть тона',
        checkInPerson: 'Сначала тест на одной пряди при дневном свете',
      },
      {
        task: 'Стрижка и длина',
        recommendation: 'Удлинённый боб, каскад до ключиц или длинные слои',
        whyFits: 'Открывает контур лица без тяжёлого объёма',
        checkInPerson: 'Уточнить у мастера густоту и поведение волос без фена',
      },
      {
        task: 'Брови и румяна',
        recommendation: 'Натуральный мягкий излом, румяна с уводом к виску',
        whyFits: 'Сохраняет живую мимику и деликатный лифтинг-эффект',
        checkInPerson: 'Оценить оттенок при естественном освещении',
      },
      {
        task: 'Макияж (день / вечер)',
        recommendation: 'Припылённая роза и шампань / ягодный и бронза',
        whyFits: 'Гармонично усиливает глаза и поддерживает мягкий контраст',
        checkInPerson: 'Сделать свотч на коже запястья и нижней челюсти',
      },
      {
        task: 'Базовый уход',
        recommendation: 'Мягкое очищение + увлажнение + SPF 30+',
        whyFits: 'Бережная основа без агрессивных активов',
        checkInPerson: 'Проба нового средства 24–48 ч; при вопросах — дерматолог',
      },
    ],
  };
}

export async function runVisualStyleAnalysis(input: {
  selfieUrl: string;
  intake: BeautyIntakeAnswers;
  botChatId: string;
  userSocialId: string;
}): Promise<{ report: BeautyAnalysisReport; source: 'protalk' | 'preview'; error?: string }> {
  const prompt = await resolveBeautyPrompt('visual_style_analysis', {
    selfieUrl: input.selfieUrl,
    intakeJson: JSON.stringify(input.intake),
  });

  const live = await callProTalkBotAsync({
    botChatId: input.botChatId,
    userSocialId: input.userSocialId,
    channelName: 'visual_style_analysis',
    message: prompt,
    meta: { hasSelfie: Boolean(input.selfieUrl) },
  });

  const fallback = buildFallbackReport(input.intake);

  if (!live) {
    return { report: fallback, source: 'preview' };
  }

  if (live.error && !live.message) {
    return { report: fallback, source: 'protalk', error: live.error };
  }

  const parsed = extractJson(live.message);
  if (!parsed) {
    return { report: fallback, source: 'protalk' };
  }

  // Merge strictly with fallback shape so UI never breaks on partial JSON keys
  const merged: BeautyAnalysisReport = {
    photoCheck:
      parsed.photoCheck && typeof parsed.photoCheck === 'object'
        ? { ...fallback.photoCheck, ...(parsed.photoCheck as Partial<BeautyAnalysisReport['photoCheck']>) }
        : fallback.photoCheck,
    baseline:
      parsed.baseline && typeof parsed.baseline === 'object'
        ? { ...fallback.baseline, ...(parsed.baseline as Partial<BeautyAnalysisReport['baseline']>) }
        : fallback.baseline,
    hairColor:
      parsed.hairColor && typeof parsed.hairColor === 'object'
        ? { ...fallback.hairColor, ...(parsed.hairColor as Partial<BeautyAnalysisReport['hairColor']>) }
        : fallback.hairColor,
    haircut:
      parsed.haircut && typeof parsed.haircut === 'object'
        ? { ...fallback.haircut, ...(parsed.haircut as Partial<BeautyAnalysisReport['haircut']>) }
        : fallback.haircut,
    browsAndMakeup:
      parsed.browsAndMakeup && typeof parsed.browsAndMakeup === 'object'
        ? {
            ...fallback.browsAndMakeup,
            ...(parsed.browsAndMakeup as Partial<BeautyAnalysisReport['browsAndMakeup']>),
          }
        : fallback.browsAndMakeup,
    basicCare:
      parsed.basicCare && typeof parsed.basicCare === 'object'
        ? { ...fallback.basicCare, ...(parsed.basicCare as Partial<BeautyAnalysisReport['basicCare']>) }
        : fallback.basicCare,
    photoLightAndAngles:
      parsed.photoLightAndAngles && typeof parsed.photoLightAndAngles === 'object'
        ? {
            ...fallback.photoLightAndAngles,
            ...(parsed.photoLightAndAngles as Partial<BeautyAnalysisReport['photoLightAndAngles']>),
          }
        : fallback.photoLightAndAngles,
    summaryTable:
      Array.isArray(parsed.summaryTable) && parsed.summaryTable.length > 0
        ? (parsed.summaryTable as BeautyAnalysisReport['summaryTable'])
        : fallback.summaryTable,
  };

  return { report: merged, source: 'protalk' };
}

export async function generateVisualStylePoster(input: {
  selfieUrl: string;
  report: BeautyAnalysisReport;
  aspectRatio: BananaAspectRatio;
  userSocialId: string;
}): Promise<{ posterImageUrl: string; source: 'protalk' | 'preview'; aiModel: string; error?: string }> {
  const persistedSelfie = input.selfieUrl.startsWith('data:image/')
    ? await resolveImageForPersistence({
        imageUrl: input.selfieUrl,
        filenamePrefix: `beauty-selfie-${input.userSocialId}`,
        targetTable: 'siims_looks',
        targetColumn: 'avatar_url',
        dbActive: isDatabasePersistent(),
      })
    : { url: input.selfieUrl, mode: 'url' as const };

  const b = input.report.baseline;
  const prompt = await resolveBeautyPrompt('visual_style_poster', {
    baselineSummary: `${b.faceShape}; волосы: ${b.hairColor}; подтон: ${b.undertone} (${b.undertoneConfidence})`,
    hairShades: input.report.hairColor.recommended.map((s) => `${s.name} (${s.swatchHex})`).join(', '),
    haircuts: input.report.haircut.options.map((h) => `${h.lengthGroup}: ${h.title}`).join('; '),
    dayPalette: `помада ${input.report.browsAndMakeup.dayPalette.lipstick}, румяна ${input.report.browsAndMakeup.dayPalette.blush}, тени ${input.report.browsAndMakeup.dayPalette.eyeshadow}`,
    eveningPalette: `помада ${input.report.browsAndMakeup.eveningPalette.lipstick}, румяна ${input.report.browsAndMakeup.eveningPalette.blush}, тени ${input.report.browsAndMakeup.eveningPalette.eyeshadow}`,
    browsSummary: input.report.browsAndMakeup.browShape.slice(0, 140),
    anglesSummary: input.report.photoLightAndAngles.angles.map((a) => a.title).join(', '),
  });

  const bananaRes = await callNanoBanana3({
    prompt,
    imageUrls: [persistedSelfie.url],
    aspectRatio: input.aspectRatio,
    background: 'opaque',
    userSocialId: input.userSocialId,
    meta: { feature: 'visual_style_poster' },
  });

  if (bananaRes.source === 'protalk') {
    if (bananaRes.error || !bananaRes.imageUrl) {
      return {
        posterImageUrl: '',
        source: 'protalk',
        aiModel: BANANA_MODEL_ID,
        error: bananaRes.error || 'Не удалось сгенерировать постер визуального стиля.',
      };
    }

    const persistedPoster = bananaRes.imageUrl.startsWith('data:image/')
      ? await resolveImageForPersistence({
          imageUrl: bananaRes.imageUrl,
          filenamePrefix: `beauty-poster-${input.userSocialId}`,
          targetTable: 'siims_looks',
          targetColumn: 'result_image_url',
          dbActive: isDatabasePersistent(),
        })
      : await mirrorRemoteImageToStorage({
          sourceUrl: bananaRes.imageUrl,
          filenamePrefix: `beauty-poster-${input.userSocialId}`,
          targetTable: 'siims_looks',
          targetColumn: 'result_image_url',
          preferredFormat: 'jpg',
        });

    return {
      posterImageUrl: persistedPoster.url,
      source: 'protalk',
      aiModel: BANANA_MODEL_ID,
    };
  }

  // Preview fallback uses existing cloud-hosted guide collage image
  const assets = await dbRepository.getAssetUrlMap();
  return {
    posterImageUrl: assets.guideStep4Collage || assets.eveningLook || '',
    source: 'preview',
    aiModel: BANANA_MODEL_ID,
  };
}
