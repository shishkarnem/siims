import {
  BANANA_ASPECT_RATIOS,
  BANANA_DEFAULT_TOKENS,
  BANANA_MODEL_ID,
  CATEGORY_LABELS_RU,
  MAX_LOOK_WARDROBE_ITEMS,
  MAX_TOTAL_REFERENCES,
  type BananaAspectRatio,
  type WardrobeCategory,
} from '../config/constants.ts';
import { getRuntimeProTalkConfig } from '../config/runtimeConfig.ts';
import { isSafeExternalApiBase } from '../utils/validators.ts';
import { DEFAULT_PROMPTS, type DbWardrobeItem } from '../db/postgresSchema.ts';
import { dbRepository, isDatabasePersistent } from '../db/postgresClient.ts';
import { logBotInteraction } from './logService.ts';
import { mirrorRemoteImageToStorage, resolveImageForPersistence } from './fileStorageService.ts';

const POLL_TIMEOUT_MS = 300_000; // 5 минут
const POLL_INTERVAL_MS = 5_000; // 5 секунд

export interface RecognitionResult {
  title: string;
  category: WardrobeCategory;
  color: string;
  season: string;
  brand: string;
  aiDescription: string;
  aiTags: string[];
  source: 'protalk' | 'preview';
  error?: string;
}

export interface CollageSelectionResult {
  title: string;
  itemIds: string[];
  makeupNote: string;
  hairstyleNote: string;
  comment: string;
  source: 'protalk' | 'preview';
  error?: string;
}

export interface BananaGenerationOptions {
  model: '829' | 'classic';
  aspectRatio?: string;
  background?: 'transparent' | 'opaque' | 'auto';
  outputFormat?: 'png' | 'jpg';
  accentStyle?: 'minimal' | 'gold_callouts' | 'magazine';
  collageBlocks?: {
    fullLook?: boolean;
    hairstyleProfile?: boolean;
    makeupBlock?: boolean;
    itemCallouts?: boolean;
    beautyInfographic?: boolean;
    posterTitle?: boolean;
  };
}

export interface TryOnResult {
  resultImageUrl: string;
  stylistSummary: string;
  source: 'protalk' | 'preview';
  aiModel: string;
  aspectRatio: string;
  backgroundMode: string;
  outputFormat: string;
  taskId: string;
  error?: string;
  tokensTotal?: number;
}

export interface AssistantReply {
  reply: string;
  source: 'protalk' | 'preview';
  chatId: string;
  error?: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function resolvePromptTemplate(slug: string, vars: Record<string, string>): Promise<string> {
  const fromDb = await dbRepository.getPromptBySlug(slug);
  const fallback = DEFAULT_PROMPTS.find((p) => p.slug === slug)?.promptTemplate || '';
  let template = fromDb?.promptTemplate || fallback;
  for (const [key, val] of Object.entries(vars)) {
    template = template.replaceAll(`{{${key}}}`, val);
  }
  return template;
}

function extractFirstJsonObject(raw: string): Record<string, unknown> | null {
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

function extractFirstHttpsUrl(raw: string): string | null {
  const match = /https:\/\/[^\s"'<>)\]]+/.exec(raw);
  return match ? match[0] : null;
}

function normalizeAspectRatio(raw?: string): BananaAspectRatio {
  if (raw && (BANANA_ASPECT_RATIOS as readonly string[]).includes(raw)) {
    return raw as BananaAspectRatio;
  }
  return '4:5';
}

function describeBlocks(blocks?: BananaGenerationOptions['collageBlocks']): string {
  const list: string[] = [];
  if (blocks?.fullLook !== false) {
    list.push('крупное реалистичное фото человека в полный рост в собранном образе');
  }
  if (blocks?.hairstyleProfile) {
    list.push('отдельный крупный портрет-профиль прически и головы');
  }
  if (blocks?.makeupBlock) {
    list.push('блок крупного плана макияжа (глаза, кожа, губы)');
  }
  if (blocks?.itemCallouts) {
    list.push('аккуратные выноски с названиями вещей и аксессуаров на русском языке');
  }
  if (blocks?.beautyInfographic) {
    list.push('компактная бьюти-инфографика с оттенками и ключевыми советами');
  }
  if (blocks?.posterTitle) {
    list.push('элегантный заголовок с названием образа и поводом кириллицей');
  }
  return list.length > 0
    ? list.join(', ')
    : 'главное реалистичное фото человека в полный рост в собранном образе';
}

function describeAccentStyle(style?: BananaGenerationOptions['accentStyle']): string {
  if (style === 'gold_callouts') {
    return 'тонкие золотые линии-выноски и деликатные сапфировые подписи';
  }
  if (style === 'magazine') {
    return 'чистая журнальная верстка с легким золотым акцентом и читаемой кириллицей';
  }
  return 'минимальный акцент (максимум чистой реалистичной фотографии, тонкие нейтральные линии)';
}

export interface AsyncBotCallResult {
  message: string;
  llm?: string;
  tokensTotal?: number;
  tokensInSource?: number;
  tokensOutSource?: number;
  tokensUser?: number;
  error?: string;
}

/**
 * Calls ProTalk async bot API (`send_message_async`) and polls `get_last_reply`
 * every 5 seconds up to 5 minutes. Every call/reply/error is recorded in `logs`.
 */
export async function callProTalkBotAsync(input: {
  botChatId: string;
  message: string;
  channelName: string;
  userSocialId: string;
  meta?: Record<string, unknown>;
}): Promise<AsyncBotCallResult | null> {
  const cfg = await getRuntimeProTalkConfig();
  if (!cfg.botToken || !cfg.botId) {
    return null;
  }
  if (!isSafeExternalApiBase(cfg.apiBaseUrl)) {
    throw new Error('Некорректный адрес API ProTalk.');
  }

  const base = cfg.apiBaseUrl.replace(/\/+$/, '');
  const sendUrl = `${base}/api/v1.0/send_message_async`;
  const replyUrl = `${base}/api/v1.0/get_last_reply`;

  const startedAt = Date.now();
  let lastError = '';

  try {
    const sendRes = await fetch(sendUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bot_id: cfg.botId,
        bot_token: cfg.botToken,
        bot_chat_id: input.botChatId,
        message: input.message,
      }),
    });

    if (!sendRes.ok) {
      throw new Error(`send_message_async вернул статус ${sendRes.status}`);
    }

    while (Date.now() - startedAt < POLL_TIMEOUT_MS) {
      await delay(POLL_INTERVAL_MS);

      const pollRes = await fetch(replyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bot_id: cfg.botId,
          bot_token: cfg.botToken,
          bot_chat_id: input.botChatId,
        }),
      });

      if (!pollRes.ok) {
        lastError = `get_last_reply вернул статус ${pollRes.status}`;
        continue;
      }

      const data = (await pollRes.json().catch(() => ({}))) as Record<string, unknown>;
      const replyText = typeof data.message === 'string' ? data.message.trim() : '';

      if (replyText) {
        const result: AsyncBotCallResult = {
          message: replyText,
          llm: typeof data.llm === 'string' ? data.llm : 'protalk-async',
          tokensTotal: Number(data.tokens_total || 0),
          tokensInSource: Number(data.tokens_in_source || 0),
          tokensOutSource: Number(data.tokens_out_source || 0),
          tokensUser: Number(data.tokens_user || 0),
        };

        await logBotInteraction({
          channelId: input.botChatId,
          userSocialId: input.userSocialId,
          userMessage: input.message,
          botReply: result.message,
          channelName: input.channelName,
          llm: result.llm,
          tokensTotal: result.tokensTotal,
          tokensInSource: result.tokensInSource,
          tokensOutSource: result.tokensOutSource,
          tokensUser: result.tokensUser,
          functionCallParams: input.meta,
        });

        return result;
      }
    }

    lastError = 'Timeout: ответ не получен за 5 минут';
    await logBotInteraction({
      channelId: input.botChatId,
      userSocialId: input.userSocialId,
      userMessage: input.message,
      botReply: '',
      channelName: input.channelName,
      functionError: lastError,
      functionCallParams: input.meta,
    });
    return { message: '', error: lastError };
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'Ошибка запроса к ProTalk API';
    await logBotInteraction({
      channelId: input.botChatId,
      userSocialId: input.userSocialId,
      userMessage: input.message,
      botReply: '',
      channelName: input.channelName,
      functionError: lastError,
      functionCallParams: input.meta,
    });
    return { message: '', error: lastError };
  }
}

export interface NanoBanana3CallResult {
  imageUrl?: string;
  taskId?: string;
  tokensTotal: number;
  rawText?: string;
  error?: string;
  source: 'protalk' | 'unconfigured';
}

/**
 * Calls ProTalk function 829 (Nano Banana 3) with strict resolution "1K".
 * Never runs layer decomposition. Logs cost using usage.total_tokens or default 50,000.
 */
export async function callNanoBanana3(input: {
  prompt: string;
  imageUrls: string[];
  aspectRatio: BananaAspectRatio;
  background: 'transparent' | 'opaque' | 'auto';
  userSocialId: string;
  meta?: Record<string, unknown>;
}): Promise<NanoBanana3CallResult> {
  const cfg = await getRuntimeProTalkConfig();
  if (!cfg.botToken || !cfg.botId || !cfg.bananaBaseId) {
    return {
      source: 'unconfigured',
      tokensTotal: 0,
      error: 'Модель генерации временно не настроена администратором.',
    };
  }
  if (!isSafeExternalApiBase(cfg.runFunctionUrl)) {
    return {
      source: 'protalk',
      tokensTotal: 0,
      error: 'Некорректный адрес функции генерации изображений.',
    };
  }

  const cleanUrls = input.imageUrls
    .map((u) => u.trim())
    .filter((u) => /^https:\/\//i.test(u))
    .slice(0, MAX_TOTAL_REFERENCES);

  const logChatId = `banana${input.userSocialId.replace(/[^a-zA-Z0-9_-]/g, '') || 'user'}`;

  const payload = {
    function_id: cfg.bananaFunctionId,
    functions_base_id: cfg.bananaBaseId,
    bot_id: cfg.botId,
    bot_token: cfg.botToken,
    arguments: {
      ai_model: BANANA_MODEL_ID,
      prompt: input.prompt,
      images_urls: cleanUrls.join(','),
      aspect_ratio: input.aspectRatio,
      resolution: '1K', // Строго 1K с учетом текущей цены
      background: input.background,
      debug: false,
      log_url: cfg.bananaLogUrl,
      log_chat_id: logChatId,
    },
  };

  try {
    const res = await fetch(cfg.runFunctionUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(180_000),
    });

    const rawBody = await res.text();
    let data: Record<string, unknown> = {};
    try {
      data = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      data = {};
    }

    const usageObj =
      data.usage && typeof data.usage === 'object' ? (data.usage as Record<string, unknown>) : null;
    const rawTokens = Number(usageObj?.total_tokens ?? data.tokens_total ?? 0);
    const tokensTotal = Number.isFinite(rawTokens) && rawTokens > 0 ? rawTokens : BANANA_DEFAULT_TOKENS;

    const apiError =
      (typeof data.error === 'string' && data.error.trim()) ||
      (typeof data.message === 'string' && !data.image_url && !Array.isArray(data.images) && !res.ok
        ? data.message.trim()
        : '') ||
      (typeof data.detail === 'string' && data.detail.trim()) ||
      (typeof data.status === 'string' && ['error', 'failed', 'blocked'].includes(data.status.toLowerCase())
        ? String(data.error_message || data.reason || data.message || `Статус ответа: ${data.status}`)
        : '');

    if (!res.ok || apiError) {
      const errorText = apiError || rawBody.slice(0, 400) || `Ошибка API генерации (HTTP ${res.status})`;
      await logBotInteraction({
        channelId: logChatId,
        userSocialId: input.userSocialId,
        userMessage: input.prompt,
        botReply: rawBody.slice(0, 1200),
        channelName: 'nano_banana_3_829',
        llm: BANANA_MODEL_ID,
        tokensTotal: res.ok ? tokensTotal : 0,
        functionError: errorText,
        functionCallParams: {
          function_id: cfg.bananaFunctionId,
          aspect_ratio: input.aspectRatio,
          resolution: '1K',
          background: input.background,
          refCount: cleanUrls.length,
          ...(input.meta || {}),
        },
      });
      return {
        source: 'protalk',
        tokensTotal: res.ok ? tokensTotal : 0,
        rawText: rawBody.slice(0, 500),
        error: errorText,
      };
    }

    const directUrl =
      typeof data.image_url === 'string' && /^https:\/\//i.test(data.image_url) ? data.image_url.trim() : '';
    const listUrl =
      Array.isArray(data.images) &&
      typeof data.images[0] === 'string' &&
      /^https:\/\//i.test(String(data.images[0]))
        ? String(data.images[0]).trim()
        : '';
    const fallbackRegexUrl = extractFirstHttpsUrl(rawBody) || '';
    const resolvedUrl = directUrl || listUrl || fallbackRegexUrl;
    const taskId = typeof data.task_id === 'string' ? data.task_id : typeof data.id === 'string' ? data.id : '';

    if (!resolvedUrl) {
      const reason =
        (typeof data.message === 'string' && data.message.trim()) ||
        (typeof data.reason === 'string' && data.reason.trim()) ||
        'Нейросеть не вернула ссылку на изображение. Возможно, сработал фильтр безопасности.';
      await logBotInteraction({
        channelId: logChatId,
        userSocialId: input.userSocialId,
        userMessage: input.prompt,
        botReply: rawBody.slice(0, 1200),
        channelName: 'nano_banana_3_829',
        llm: BANANA_MODEL_ID,
        tokensTotal,
        functionError: reason,
        functionCallParams: {
          function_id: cfg.bananaFunctionId,
          aspect_ratio: input.aspectRatio,
          resolution: '1K',
          background: input.background,
          refCount: cleanUrls.length,
          ...(input.meta || {}),
        },
      });
      return {
        source: 'protalk',
        tokensTotal,
        taskId,
        rawText: rawBody.slice(0, 500),
        error: reason,
      };
    }

    await logBotInteraction({
      channelId: logChatId,
      userSocialId: input.userSocialId,
      userMessage: input.prompt,
      botReply: resolvedUrl,
      channelName: 'nano_banana_3_829',
      llm: BANANA_MODEL_ID,
      tokensTotal,
      functionCallParams: {
        function_id: cfg.bananaFunctionId,
        aspect_ratio: input.aspectRatio,
        resolution: '1K',
        background: input.background,
        refCount: cleanUrls.length,
        task_id: taskId,
        ...(input.meta || {}),
      },
    });

    return {
      source: 'protalk',
      imageUrl: resolvedUrl,
      taskId,
      tokensTotal,
    };
  } catch (err) {
    const errorText = err instanceof Error ? err.message : 'Сбой сети при обращении к модели генерации.';
    await logBotInteraction({
      channelId: logChatId,
      userSocialId: input.userSocialId,
      userMessage: input.prompt,
      botReply: '',
      channelName: 'nano_banana_3_829',
      llm: BANANA_MODEL_ID,
      tokensTotal: 0,
      functionError: errorText,
      functionCallParams: {
        function_id: cfg.bananaFunctionId,
        aspect_ratio: input.aspectRatio,
        resolution: '1K',
        background: input.background,
        refCount: cleanUrls.length,
        ...(input.meta || {}),
      },
    });
    return {
      source: 'protalk',
      tokensTotal: 0,
      error: errorText,
    };
  }
}

export async function recognizeWardrobeImage(input: {
  title: string;
  category: WardrobeCategory;
  imageUrl: string;
  botChatId: string;
  userSocialId: string;
}): Promise<RecognitionResult> {
  const cfg = await getRuntimeProTalkConfig();
  const label = CATEGORY_LABELS_RU[input.category];
  const prompt = await resolvePromptTemplate('wardrobe_recognize', {
    title: input.title || label,
    category: label,
    imageUrl: input.imageUrl,
  });

  const live = await callProTalkBotAsync({
    botChatId: input.botChatId,
    userSocialId: input.userSocialId,
    channelName: 'wardrobe_recognize',
    message: prompt,
    meta: { title: input.title, category: input.category },
  });

  if (live && live.error && !live.message) {
    return {
      title: input.title,
      category: input.category,
      color: '',
      season: 'Всесезонный',
      brand: '',
      aiDescription: '',
      aiTags: [],
      source: 'protalk',
      error: live.error,
    };
  }

  if (live && live.message) {
    const parsed = extractFirstJsonObject(live.message);
    if (parsed) {
      return {
        title: input.title,
        category: input.category,
        color: typeof parsed.color === 'string' && parsed.color ? parsed.color : 'Сапфировый',
        season: typeof parsed.season === 'string' && parsed.season ? parsed.season : 'Всесезонный',
        brand: typeof parsed.brand === 'string' ? parsed.brand : '',
        aiDescription:
          typeof parsed.description === 'string' && parsed.description
            ? parsed.description
            : 'Элемент распознан через нейросеть.',
        aiTags: Array.isArray(parsed.tags)
          ? parsed.tags.map(String).slice(0, 6)
          : [label.toLowerCase()],
        source: 'protalk',
      };
    }
    return {
      title: input.title,
      category: input.category,
      color: 'Определено ИИ',
      season: 'Всесезонный',
      brand: '',
      aiDescription: live.message.slice(0, 400),
      aiTags: [label.toLowerCase(), 'стиль'],
      source: 'protalk',
    };
  }

  const colorByCategory: Record<WardrobeCategory, string> = {
    portrait: 'Натуральный тон',
    outerwear: 'Жемчужно-белый',
    tops: 'Ледяной голубой',
    bottoms: 'Глубокий синий',
    dresses: 'Небесно-голубой',
    shoes: 'Золотистый шампань',
    accessories: 'Матовое золото',
    makeup: 'Сияющий нюд',
    hairstyle: 'Теплый шатен',
  };
  const descriptionByCategory: Record<WardrobeCategory, string> = {
    portrait: 'Личный портретный референс для виртуальной примерки. Подходит для сохранения внешности, позы и черт лица.',
    outerwear: 'Структурированный силуэт с чистыми линиями плеч. Хорошо сочетается с шелковой базой и золотыми акцентами.',
    tops: 'Легкая дышащая фактура с деликатным переливом. Подходит как основа для многослойных дневных и вечерних образов.',
    bottoms: 'Аккуратная посадка по талии и вытянутый силуэт. Легко балансирует объемные жакеты и короткие топы.',
    dresses: 'Женственный силуэт с плавной драпировкой. Подчеркивает линию талии и красиво отражает свет в движении.',
    shoes: 'Универсальная пара для городских и вечерних выходов. Выгодно завершает образ с акцентом на светлую палитру.',
    accessories: 'Тонкий ювелирный акцент с благородным блеском. Объединяет элементы комплекта в единую стилистическую историю.',
    makeup: 'Чистый сияющий тон с мягким подсвечиванием скул и деликатным акцентом на глаза и губы.',
    hairstyle: 'Пластичная укладка с естественным объемом и гладкой текстурой прядей.',
  };

  const previewResult: RecognitionResult = {
    title: input.title || label,
    category: input.category,
    color: colorByCategory[input.category],
    season: input.category === 'outerwear' ? 'Весна' : 'Всесезонный',
    brand: 'Определено в предпросмотре',
    aiDescription: descriptionByCategory[input.category],
    aiTags: [label.toLowerCase(), 'капсула', 'стиль'],
    source: 'preview',
  };

  if (!cfg.botToken) {
    await logBotInteraction({
      channelId: input.botChatId,
      userSocialId: input.userSocialId,
      userMessage: prompt,
      botReply: previewResult.aiDescription,
      channelName: 'wardrobe_recognize',
      llm: 'preview-fallback',
      functionCallParams: { title: input.title, category: input.category },
    });
  }

  return previewResult;
}

/**
 * Step 1 of virtual try-on: selects matching items from the user's wardrobe
 * to build an editable collage board before final image generation.
 */
export async function selectWardrobeCollage(input: {
  occasion: string;
  wish: string;
  items: DbWardrobeItem[];
  botChatId: string;
  userSocialId: string;
}): Promise<CollageSelectionResult> {
  const cfg = await getRuntimeProTalkConfig();
  const selectableItems = input.items.filter((i) => i.category !== 'portrait');
  const compactWardrobe = selectableItems.slice(0, 40).map((i) => ({
    id: i.id,
    title: i.title,
    category: CATEGORY_LABELS_RU[i.category],
    color: i.color,
    season: i.season,
  }));

  let prompt = await resolvePromptTemplate('collage_selector', {
    occasion: input.occasion || 'Повседневный выход',
    wish: input.wish || 'Гармоничный и элегантный образ',
    wardrobeJson: JSON.stringify(compactWardrobe),
  });
  if (!prompt.includes('13')) {
    prompt += `\nСТРОГОЕ ОГРАНИЧЕНИЕ: выбери не более ${MAX_LOOK_WARDROBE_ITEMS} предметов гардероба (1 фото пользователя + до 13 предметов = максимум ${MAX_TOTAL_REFERENCES} референсов). В поле comment подробно объясни, почему выбраны именно эти предметы.`;
  }

  const live = await callProTalkBotAsync({
    botChatId: input.botChatId,
    userSocialId: input.userSocialId,
    channelName: 'collage_selector',
    message: prompt,
    meta: { occasion: input.occasion, itemCount: compactWardrobe.length, maxPick: MAX_LOOK_WARDROBE_ITEMS },
  });

  const validIds = new Set(selectableItems.map((i) => i.id));

  if (live && live.error && !live.message) {
    return {
      title: '',
      itemIds: [],
      makeupNote: '',
      hairstyleNote: '',
      comment: '',
      source: 'protalk',
      error: live.error,
    };
  }

  if (live && live.message) {
    const parsed = extractFirstJsonObject(live.message);
    if (parsed) {
      const picked = Array.isArray(parsed.itemIds)
        ? Array.from(new Set(parsed.itemIds.map(String).filter((id) => validIds.has(id)))).slice(
            0,
            MAX_LOOK_WARDROBE_ITEMS
          )
        : [];
      return {
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim().slice(0, 80) : `Образ: ${input.occasion}`,
        itemIds:
          picked.length > 0
            ? picked
            : selectableItems.slice(0, Math.min(4, MAX_LOOK_WARDROBE_ITEMS, selectableItems.length)).map((i) => i.id),
        makeupNote: typeof parsed.makeupNote === 'string' ? parsed.makeupNote.slice(0, 160) : 'Сияющий естественный тон с легким акцентом на глаза',
        hairstyleNote: typeof parsed.hairstyleNote === 'string' ? parsed.hairstyleNote.slice(0, 160) : 'Мягкие гладкие волны',
        comment: typeof parsed.comment === 'string' ? parsed.comment.slice(0, 800) : 'Комплект подобран по цвету и фактурам.',
        source: 'protalk',
      };
    }
    return {
      title: `Образ: ${input.occasion || 'Повседневный'}`,
      itemIds: selectableItems.slice(0, Math.min(4, MAX_LOOK_WARDROBE_ITEMS, selectableItems.length)).map((i) => i.id),
      makeupNote: 'Чистый сияющий тон',
      hairstyleNote: 'Естественная укладка',
      comment: live.message.slice(0, 800),
      source: 'protalk',
    };
  }

  // Preview fallback only when bot token is not configured
  const fallbackIds = selectableItems.slice(0, Math.min(4, MAX_LOOK_WARDROBE_ITEMS, selectableItems.length)).map((i) => i.id);
  const result: CollageSelectionResult = {
    title: `Подборка: ${input.occasion || 'Стильный выход'}`,
    itemIds: fallbackIds,
    makeupNote: 'Сияющий тон, мягкий хайлайтер и нюдовый блеск',
    hairstyleNote: 'Гладкие волны с деликатным объемом',
    comment: `Базовая подборка из ${fallbackIds.length} поз. (максимум ${MAX_LOOK_WARDROBE_ITEMS} предметов + 1 фото себя). Вы можете вручную менять, добавлять и убирать плитки перед генерацией.`,
    source: 'preview',
  };

  if (!cfg.botToken) {
    await logBotInteraction({
      channelId: input.botChatId,
      userSocialId: input.userSocialId,
      userMessage: prompt,
      botReply: result.comment,
      channelName: 'collage_selector',
      llm: 'preview-fallback',
      functionCallParams: { occasion: input.occasion, count: fallbackIds.length },
    });
  }

  return result;
}

export async function generateVirtualTryOn(input: {
  title: string;
  occasion: string;
  avatarUrl: string;
  items: DbWardrobeItem[];
  makeupNote: string;
  hairstyleNote: string;
  botChatId: string;
  userSocialId: string;
  options: BananaGenerationOptions;
}): Promise<TryOnResult> {
  const cfg = await getRuntimeProTalkConfig();
  const modelMode = input.options.model === 'classic' ? 'classic' : '829';
  const aspectRatio = normalizeAspectRatio(input.options.aspectRatio);
  const outputFormat = input.options.outputFormat === 'png' ? 'png' : 'jpg';
  const background =
    input.options.background === 'transparent' || outputFormat === 'png'
      ? 'transparent'
      : input.options.background === 'auto'
        ? 'auto'
        : 'opaque';

  const itemSummary = input.items.map((item) => `${item.title} (${CATEGORY_LABELS_RU[item.category]})`).join(', ');
  const assets = await dbRepository.getAssetUrlMap();
  const fallbackImage =
    input.occasion.toLowerCase().includes('вечер') ||
    input.items.some((i) => i.category === 'dresses' || i.category === 'makeup')
      ? assets.eveningLook || ''
      : assets.casualLook || '';

  if (modelMode === '829') {
    const backgroundNote =
      background === 'transparent'
        ? 'Фон изображения прозрачный (PNG без лишнего фона).'
        : 'Реалистичный нейтральный фон в мягком студийном или городском свете.';
    const prompt = await resolvePromptTemplate('banana_look_infographic', {
      title: input.title,
      occasion: input.occasion,
      items: itemSummary,
      makeupNote: input.makeupNote || 'сияющий естественный',
      hairstyleNote: input.hairstyleNote || 'мягкие волны',
      blocks: describeBlocks(input.options.collageBlocks),
      accentStyle: describeAccentStyle(input.options.accentStyle),
      backgroundNote,
    });

    const cappedItems = input.items.slice(0, MAX_LOOK_WARDROBE_ITEMS);
    const refUrls = [
      input.avatarUrl,
      ...cappedItems.map((i) => i.imageUrl),
    ]
      .filter((u) => /^https:\/\//i.test(u))
      .slice(0, MAX_TOTAL_REFERENCES);

    const bananaRes = await callNanoBanana3({
      prompt,
      imageUrls: refUrls,
      aspectRatio,
      background,
      userSocialId: input.userSocialId,
      meta: { title: input.title, itemCount: cappedItems.length, refCount: refUrls.length, outputFormat },
    });

    if (bananaRes.source === 'protalk') {
      if (bananaRes.error || !bananaRes.imageUrl) {
        return {
          resultImageUrl: '',
          stylistSummary: '',
          source: 'protalk',
          aiModel: BANANA_MODEL_ID,
          aspectRatio,
          backgroundMode: background,
          outputFormat,
          taskId: bananaRes.taskId || '',
          tokensTotal: bananaRes.tokensTotal,
          error: bananaRes.error || 'Не удалось сгенерировать изображение.',
        };
      }

      // Download temporary AI image URL (or base64) and permanently save as a file in our ProTalk Storage
      const persisted = bananaRes.imageUrl.startsWith('data:image/')
        ? await resolveImageForPersistence({
            imageUrl: bananaRes.imageUrl,
            filenamePrefix: `look-829-${input.userSocialId}`,
            targetTable: 'siims_looks',
            targetColumn: 'result_image_url',
            dbActive: isDatabasePersistent(),
          })
        : await mirrorRemoteImageToStorage({
            sourceUrl: bananaRes.imageUrl,
            filenamePrefix: `look-829-${input.userSocialId}`,
            targetTable: 'siims_looks',
            targetColumn: 'result_image_url',
            preferredFormat: outputFormat,
          });

      return {
        resultImageUrl: persisted.url,
        stylistSummary: `Образ «${input.title}» создан в основной модели (1K, ${aspectRatio}, ${
          background === 'transparent' ? 'PNG прозрачный фон' : 'JPG'
        }). Изображение сохранено по постоянной ссылке в базе данных.`,
        source: 'protalk',
        aiModel: BANANA_MODEL_ID,
        aspectRatio,
        backgroundMode: background,
        outputFormat,
        taskId: bananaRes.taskId || '',
        tokensTotal: bananaRes.tokensTotal,
      };
    }

    // Preview fallback when model 829 is unconfigured
    return {
      resultImageUrl: fallbackImage,
      stylistSummary: `Образ «${input.title}» (${input.items.length} поз.) сформирован в режиме предпросмотра (1K, ${aspectRatio}).`,
      source: 'preview',
      aiModel: BANANA_MODEL_ID,
      aspectRatio,
      backgroundMode: background,
      outputFormat,
      taskId: '',
    };
  }

  // Classic ProTalk bot try-on
  const prompt = await resolvePromptTemplate('virtual_try_on', {
    title: input.title,
    occasion: input.occasion,
    items: itemSummary,
    makeupNote: input.makeupNote || 'сияющий естественный',
    hairstyleNote: input.hairstyleNote || 'мягкие волны',
    avatarUrl: input.avatarUrl,
  });

  const live = await callProTalkBotAsync({
    botChatId: input.botChatId,
    userSocialId: input.userSocialId,
    channelName: 'virtual_try_on',
    message: prompt,
    meta: { title: input.title, itemCount: input.items.length },
  });

  if (live && live.error && !live.message) {
    return {
      resultImageUrl: '',
      stylistSummary: '',
      source: 'protalk',
      aiModel: 'classic',
      aspectRatio,
      backgroundMode: 'opaque',
      outputFormat: 'jpg',
      taskId: '',
      error: live.error,
    };
  }

  if (live && live.message) {
    const tempUrl = extractFirstHttpsUrl(live.message);
    let finalUrl = fallbackImage;
    if (tempUrl) {
      const persisted = await mirrorRemoteImageToStorage({
        sourceUrl: tempUrl,
        filenamePrefix: `look-classic-${input.userSocialId}`,
        targetTable: 'siims_looks',
        targetColumn: 'result_image_url',
        preferredFormat: 'jpg',
      });
      finalUrl = persisted.url;
    }
    return {
      resultImageUrl: finalUrl,
      stylistSummary: live.message.slice(0, 800),
      source: 'protalk',
      aiModel: 'classic',
      aspectRatio,
      backgroundMode: 'opaque',
      outputFormat: 'jpg',
      taskId: '',
      tokensTotal: live.tokensTotal,
    };
  }

  const summary = `Образ «${input.title}» (${input.items.length} поз.) сформирован в режиме предпросмотра. Макияж: ${
    input.makeupNote || 'сияющий естественный'
  }. Прическа: ${input.hairstyleNote || 'мягкие волны'}.`;

  if (!cfg.botToken) {
    await logBotInteraction({
      channelId: input.botChatId,
      userSocialId: input.userSocialId,
      userMessage: prompt,
      botReply: summary,
      channelName: 'virtual_try_on',
      llm: 'preview-fallback',
      functionCallParams: { title: input.title, itemCount: input.items.length },
    });
  }

  return {
    resultImageUrl: fallbackImage,
    stylistSummary: summary,
    source: 'preview',
    aiModel: 'classic',
    aspectRatio,
    backgroundMode: 'opaque',
    outputFormat: 'jpg',
    taskId: '',
  };
}

export async function askStylistAssistant(input: {
  message: string;
  items: DbWardrobeItem[];
  botChatId: string;
  userSocialId: string;
  isGuest: boolean;
}): Promise<AssistantReply> {
  const cfg = await getRuntimeProTalkConfig();
  const wardrobeList = input.items
    .slice(0, 15)
    .map((i) => `${i.title} (${CATEGORY_LABELS_RU[i.category]})`)
    .join('; ');

  const prompt = await resolvePromptTemplate('stylist_assistant', {
    wardrobe: wardrobeList || (input.isGuest ? 'гостевой режим без авторизации' : 'пока пуст'),
    message: input.message,
  });

  const live = await callProTalkBotAsync({
    botChatId: input.botChatId,
    userSocialId: input.userSocialId,
    channelName: input.isGuest ? 'assistant_guest' : 'assistant_user',
    message: prompt,
    meta: { isGuest: input.isGuest, itemCount: input.items.length },
  });

  if (live && live.error && !live.message) {
    return {
      reply: '',
      source: 'protalk',
      chatId: input.botChatId,
      error: live.error,
    };
  }

  if (live && live.message) {
    return { reply: live.message, source: 'protalk', chatId: input.botChatId };
  }

  const q = input.message.toLowerCase();
  const count = input.items.length;
  const sampleTitles = input.items.slice(0, 3).map((i) => `«${i.title}»`).join(', ');
  let previewReply = '';

  if (q.includes('вечер') || q.includes('праздник') || q.includes('свидан')) {
    previewReply = `Для вечернего выхода соберите контраст гладкой фактуры и золотого акцента. ${
      sampleTitles ? `Из вашего гардероба подойдут: ${sampleTitles}.` : 'Добавьте платье или шелковую блузу в раздел «Гардероб».'
    } Рекомендую гладкий пучок и легкий золотистый хайлайтер на скулы.`;
  } else if (q.includes('макияж') || q.includes('волос') || q.includes('причес')) {
    previewReply =
      'В стиле «Siims» лучше всего работают чистая сияющая кожа, прочесанные брови и один выразительный акцент — например, мерцающий внутренний уголок глаза. Для дневного образа выберите мягкие волны, для деловой или вечерней встречи — собранный гладкий силуэт.';
  } else if (q.includes('капсул') || q.includes('офис') || q.includes('делов')) {
    previewReply = input.isGuest
      ? 'Для собранной капсулы сочетайте светлый структурированный жакет, однотонный шелковый топ и лаконичную обувь. Войдите в личный кабинет, чтобы я подбирал образы прямо из вашего гардероба.'
      : `Сейчас в вашем шкафу ${count} поз. Для собранной капсулы сочетайте светлый структурированный жакет, однотонный шелковый топ и лаконичную обувь. Перейдите в «Примерочную», отметьте вещи и соберите готовый комплект с заметкой по макияжу.`;
  } else {
    previewReply = input.isGuest
      ? `Привет! Вы общаетесь со стилистом «Siims» в гостевой сессии (${input.botChatId}). Спросите про вечерний выход, капсулу, макияж или прическу — а после регистрации я подключу ваш личный цифровой гардероб.`
      : `Я вижу в вашем цифровом гардеробе ${count} поз.${
          sampleTitles ? ` Например: ${sampleTitles}.` : ''
        } Напишите повод (офис, вечер, прогулка) или спросите про макияж и прическу — подскажу готовое сочетание.`;
  }

  if (!cfg.botToken) {
    await logBotInteraction({
      channelId: input.botChatId,
      userSocialId: input.userSocialId,
      userMessage: input.message,
      botReply: previewReply,
      channelName: input.isGuest ? 'assistant_guest' : 'assistant_user',
      llm: 'preview-fallback',
      functionCallParams: { isGuest: input.isGuest },
    });
  }

  return { reply: previewReply, source: 'preview', chatId: input.botChatId };
}
