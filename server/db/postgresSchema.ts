import type { WardrobeCategory } from '../config/constants.ts';

export type UserRole = 'super_admin' | 'model';

export const SUPER_ADMIN_UID = '98729076058';

export function resolveUserRole(uid: string, storedRole?: string | null): UserRole {
  if (uid === SUPER_ADMIN_UID || storedRole === 'super_admin') {
    return 'super_admin';
  }
  return 'model';
}

export interface DbUser {
  id: string;
  uid: string;
  role: UserRole;
  email: string;
  displayName: string;
  passwordHash: string;
  avatarUrl: string;
  balanceIirki: number;
  referredByUid: string | null;
  referralBonusGranted: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  uid: string;
  role: UserRole;
  email: string;
  displayName: string;
  avatarUrl: string;
  balanceIirki: number;
  referredByUid: string | null;
  createdAt: string;
}

export interface DbWardrobeItem {
  id: string;
  userId: string;
  title: string;
  category: WardrobeCategory;
  imageUrl: string;
  color: string;
  season: string;
  brand: string;
  aiDescription: string;
  aiTags: string[];
  recognitionSource: 'protalk' | 'preview';
  createdAt: string;
}

export interface DbLook {
  id: string;
  userId: string;
  title: string;
  occasion: string;
  avatarUrl: string;
  itemIds: string[];
  makeupNote: string;
  hairstyleNote: string;
  resultImageUrl: string;
  stylistSummary: string;
  generationSource: 'protalk' | 'preview';
  aiModel?: string;
  aspectRatio?: string;
  backgroundMode?: string;
  outputFormat?: string;
  collageConfig?: Record<string, unknown>;
  taskId?: string;
  createdAt: string;
}

export interface DbResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
}

export interface DbPrompt {
  id: string;
  slug: string;
  title: string;
  category: string;
  promptTemplate: string;
  updatedAt: string;
}

export interface DbAsset {
  id: string;
  assetKey: string;
  filename: string;
  url: string;
  localPath: string;
  updatedAt: string;
}

export interface DbLogEntry {
  id?: string;
  channelId: string;
  userSocialId: string;
  userMessage: string;
  botReply: string;
  channelName: string;
  botId: string;
  llm: string;
  apiKey: string;
  tokensTotal: number;
  tokensInSource: number;
  tokensOutSource: number;
  functionError: string;
  functionCallParams: string;
  serverName: string;
  tokensUser: number;
  rub: number;
  createdAt?: string;
}

export type TransactionType =
  | 'signup_bonus'
  | 'referral_bonus'
  | 'purchase'
  | 'generation_charge'
  | 'generation_refund'
  | 'stylist_message'
  | 'collage_selection'
  | 'wardrobe_recognition'
  | 'wardrobe_refund'
  | 'admin_adjust';

export interface DbTransaction {
  id: string;
  userId: string;
  uid: string;
  amount: number;
  balanceAfter: number;
  txType: TransactionType;
  description: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface DailyUsageSummary {
  usageDate: string;
  nextResetAt: string;
  freeGenerationsUsed: number;
  freeGenerationsLimit: number;
  freeGenerationsLeft: number;
  freeRecognitionsUsed: number;
  freeRecognitionsLimit: number;
  freeRecognitionsLeft: number;
}

export interface LogFilterOptions {
  limit?: number;
  search?: string;
  channel?: string;
  uid?: string;
  status?: 'all' | 'success' | 'error';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'created_at' | 'tokens_total' | 'rub';
  sortDir?: 'asc' | 'desc';
}

export interface LogCostSummary {
  count: number;
  totalTokens: number;
  totalRub: number;
  avgRub: number;
  errorCount: number;
}

export const DEFAULT_PROMPTS: Array<{
  slug: string;
  title: string;
  category: string;
  promptTemplate: string;
}> = [
  {
    slug: 'wardrobe_recognize',
    title: 'Распознавание вещи / бьюти по фото',
    category: 'recognition',
    promptTemplate:
      'Распознай элемент гардероба или бьюти-референс на изображении для приложения «Siims». Название: "{{title}}". Категория: "{{category}}". Изображение: {{imageUrl}}. Верни строго JSON с полями: color, season, brand, description, tags (массив строк до 5 тегов).',
  },
  {
    slug: 'virtual_try_on',
    title: 'Виртуальная примерка полного образа',
    category: 'studio',
    promptTemplate:
      'Собери рекомендацию и генерацию виртуальной примерки образа «{{title}}» для повода «{{occasion}}». Выбранные вещи: {{items}}. Пожелания по макияжу: {{makeupNote}}. Прическа: {{hairstyleNote}}. Аватар пользователя: {{avatarUrl}}.',
  },
  {
    slug: 'stylist_assistant',
    title: 'Персональный ИИ-стилист (чат)',
    category: 'assistant',
    promptTemplate:
      'Ты персональный ИИ-стилист и бьюти-консультант приложения «Siims». Отвечай лаконично, дружелюбно, на русском языке, с упором на гармонию силуэтов, цвета, макияжа и причесок. Гардероб пользователя: {{wardrobe}}. Вопрос пользователя: {{message}}',
  },
  {
    slug: 'collage_selector',
    title: 'Подбор коллажа вещей из гардероба (Шаг 1)',
    category: 'studio',
    promptTemplate:
      'Подбери стильный гармоничный образ из гардероба пользователя для повода «{{occasion}}» и пожеланий «{{wish}}». Доступные вещи (JSON): {{wardrobeJson}}. СТРОГОЕ ОГРАНИЧЕНИЕ: выбери не более 13 предметов гардероба (так как 1 слот занят фото пользователя, максимум 14 референсов). Верни строго JSON: {"title":"название образа","itemIds":["id1","id2"],"makeupNote":"короткое описание макияжа на русском","hairstyleNote":"короткое описание прически на русском","comment":"подробное объяснение на русском, почему выбраны именно эти предметы и как они сочетаются"}.',
  },
  {
    slug: 'banana_look_infographic',
    title: 'Nano Banana 3 — Фото-коллаж и инфографика',
    category: 'studio',
    promptTemplate:
      'Высокодетализированная реалистичная fashion-фотография (главный акцент — живое реалистичное фото человека с референса, естественная кожа, натуральный свет и фактура тканей). Образ «{{title}}», повод: «{{occasion}}». Выбранные вещи и детали с референсов: {{items}}. Макияж: {{makeupNote}}. Прическа: {{hairstyleNote}}. Композиция единым аккуратным коллажем: {{blocks}}. Стилевое оформление: {{accentStyle}} — фирменный стиль «Siims» (глубокий сапфировый и благородное золото) использовать только как деликатный акцент в тонких линиях выносок и подписях, не перекрывая реалистичность фотографии. Все текстовые подписи и инфографика строго на грамотном русском языке (кириллица без ошибок). {{backgroundNote}}',
  },
  {
    slug: 'tg_admin_registration',
    title: 'Telegram: Новая регистрация',
    category: 'telegram',
    promptTemplate:
      'Новая регистрация в Siims\nИмя: {{displayName}}\nEmail: {{email}}\nUID: {{uid}}\nРоль: {{role}}\nБаланс при входе: {{balance}} ИИрок\nДомен: {{domain}}\nПригласил UID: {{referredByUid}}\nВремя (МСК): {{timestamp}}',
  },
  {
    slug: 'tg_admin_referral',
    title: 'Telegram: Реферальный бонус',
    category: 'telegram',
    promptTemplate:
      'Начислен реферальный бонус +{{bonus}} ИИрок\nПригласил: {{inviterName}} (UID: {{inviterUid}})\nНовый участник: {{invitedName}} (UID: {{invitedUid}})\nДомен: {{domain}}\nВремя (МСК): {{timestamp}}',
  },
  {
    slug: 'tg_admin_purchase',
    title: 'Telegram: Покупка / пополнение ИИрок',
    category: 'telegram',
    promptTemplate:
      'Покупка / пополнение ИИрок\nПользователь: {{displayName}} ({{email}})\nUID: {{uid}}\nОперация: {{txType}}\nСумма: +{{amount}} ИИрок\nБаланс после: {{balanceAfter}} ИИрок\nКомментарий: {{description}}\nДомен: {{domain}}\nВремя (МСК): {{timestamp}}',
  },
  {
    slug: 'visual_style_analysis',
    title: 'Консультант по визуальному стилю (JSON-разбор)',
    category: 'beauty',
    promptTemplate:
      'Отвечай только на русском языке. Ты бережный и профессиональный консультант по визуальному стилю приложения «Siims». Проанализируй селфи ({{selfieUrl}}) и анкету пользователя ({{intakeJson}}) и собери практические рекомендации по волосам, стрижке, бровям, макияжу, базовому уходу и свету для фото.\nСначала проверь качество фотографии: лицо строго анфас, дневной свет от окна, нейтральный баланс белого, отсутствие макияжа, фильтров, цветных ламп и жёстких теней. Если фото не подходит, укажи photoCheck.suitable = false и коротко объясни, как переснять, не делая выводов о внешности.\nСохраняй уважительный тон. Никогда не оценивай внешность словами «красивая», «некрасивая», «правильная» или «неправильная». Не давай точных формул красителя, не привязывай рекомендации к конкретным брендам, не ставь диагнозов по коже и не назначай активные средства. Если есть воспаления, пигментация, зуд, боль или лечение — советуй консультацию дерматолога.\nВерни СТРОГО один JSON-объект со структурой: photoCheck { suitable, verdict, retakeTips[] }, baseline { faceShape, hairColor, eyeColor, contrastLevel, undertone, undertoneConfidence ("высокая"|"средняя"|"низкая"), cannotDetermine[] }, hairColor { recommended[5]: {name, swatchHex, effect}, caution[3]: {group, reason}, coloristNote }, haircut { options[3]: {lengthGroup, title, endPoint, rootVolume, layersPartingBangs}, clarifyingQuestions[] }, browsAndMakeup { browShape, blushPlacement, dayPalette {mood, lipstick, lipstickHex, blush, blushHex, eyeshadow, eyeshadowHex}, eveningPalette {...}, noBrandsNote }, basicCare { questions[5], routine {cleansing, hydration, spf}, patchTestNote, dermatologistNote }, photoLightAndAngles { angles[3]: {title, shotType, phoneHeight, windowLight, chinPosition, distance} }, summaryTable[6]: {task, recommendation, whyFits, checkInPerson}.',
  },
  {
    slug: 'visual_style_poster',
    title: 'Nano Banana 3 — Постер-паспорт визуального стиля',
    category: 'beauty',
    promptTemplate:
      'Создай изысканный журнальный постер-инфографику на русском языке «Паспорт визуального стиля · Siims» (формат editorial lookbook). В центре или слева — реалистичное фото человека с референса без искажения лица. Фон: благородный глубокий сапфировый (#03284b) с тонкими золотыми линиями-разделителями и деликатными уголками. Включи наглядные аккуратные блоки с цветовыми кружками-свотчами и короткими читаемыми подписями на грамотном русском языке (кириллица без ошибок):\n1) Исходные данные: {{baselineSummary}}\n2) 5 оттенков волос: {{hairShades}}\n3) 3 стрижки: {{haircuts}}\n4) Дневная палитра макияжа: {{dayPalette}}\n5) Вечерняя палитра макияжа: {{eveningPalette}}\n6) Брови и румяна: {{browsSummary}}\n7) 3 ракурса и свет: {{anglesSummary}}\nУважительный редакционный стиль без оценочных слов и брендов. Максимальная фотореалистичность портрета и чёткость кириллицы.',
  },
];

export const DEFAULT_LOCAL_ASSETS: Array<{
  assetKey: string;
  filename: string;
  localPath: string;
  url: string;
}> = [
  {
    assetKey: 'logo',
    filename: 'siims_logo_transparent.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTGEgIwIcNlo6CmEpZzFBGS5tIQwJAjVoOQoeKxssKzYjAXcYRDIxZxQmECgZHBciIA0cXTxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  {
    assetKey: 'heroAtelier',
    filename: 'hero_siims_atelier_1797905008742.jpg',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTCggIwF0GR8wFGMkBQ9nBExlZiNOfFcpahodDi0sKyM7KEQeAzIxZxQmAyc7GRAgJytqIikIECN3FHYHIHxiCjgIQxoTFBh8aFxdYGpbAWADfCBzGSQXCQhpF1gKHxtbPj9qVWw1RShQQykiEDcYHiYmIw4bERR0Y1IGawR2UgRkckB1Qg.jpg',
  },
  {
    assetKey: 'casualLook',
    filename: 'showcase_casual_look_1797905009487.jpg',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTCwgIwF0HAVbEicFemp6Nkx8PToRDS86FQ8XPy0sKyMrKEQeAzIxZxQlAxc4dTkJCXULACkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  },
  {
    assetKey: 'eveningLook',
    filename: 'showcase_evening_look_1797905008017.jpg',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTCAgIwF0E1wKGiMGRy0GN0x5ZgIXEwhoMS5VPT0sK2kRKEQeAzIxZxQlECMTCzMiPjJiPQ8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  },
  {
    assetKey: 'silkDress',
    filename: 'item_silk_dress_1797905010071.jpg',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTGkgIwF0FFhaE2NUW2B8Pg1_fANKE1c7agknBxssK2kBKEQeAzIxZxQlPxIrFRFdJX0PGQ8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  },
  {
    assetKey: 'goldBlazer',
    filename: 'item_gold_blazer_1797905009638.jpg',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHTG0gIwF0DkBaKRcjAipWMSliY3INcw8wAjgKfT0sK2k7KEQeAzIxZxQmFnwlGg0SES0gAzkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg',
  },
  {
    assetKey: 'luxuryCloset',
    filename: 'luxury_closet.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTRogIwIcKBUvNWcaUSwCNxV4GRkgcjVsYFBWCi0sKzZkAXcYRDIxZxQnLDUCMmU8Bi0iQDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  {
    assetKey: 'salonLounge',
    filename: 'salon_lounge.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTR4gIwIcbSMZEztWYjNcdlhmIRw9FjM8PQQHCi0sKykZAXcYRDIxZxQlN3AUPAceDXAwWSxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  {
    assetKey: 'boutiqueAtelier',
    filename: 'boutique_atelier.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTRIgIwIfETkFKCFaejhMEhtQZX9UDw4LYgJcDz0sKykzAXcYRDIxZxQgVBUKHAdfDHRvCjxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  {
    assetKey: 'goldWavesBg',
    filename: 'gold_waves_bg.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTRYgIwIfDR0uAxcKdBN2LRlaNi4oNEscOQIKdRssKykjAXcYRDIxZxQgTgNLPTxcHRxiGzxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  {
    assetKey: 'facetedGlassBg',
    filename: 'faceted_glass_bg.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTQogIwIfOBsYaSMnBR0AKyYBGwoMJhAfOiwgLAssKylkAXcYRDIxZxQlIxQzGyokM2giOhJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  {
    assetKey: 'russianFrameBg',
    filename: 'russian_frame_bg.png',
    localPath: '',
    url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTQ4gIwIfPB4EDTwsASl_E1N6AXMJKxMqOiceFj0sKygZAXcYRDIxZxQmHAgNHSdeUxQzCjxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  },
  // Landing 2K models (compressed lossless 32-bit RGBA PNG, hosted in ProTalk Cloud Storage)
  { assetKey: 'parallaxModelBase', filename: 'model_base.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQm0gIws_FVU8E2JPZxcEczN-OCU7PzUqBAU3cAssK2xkFXcYRDIxZxQnKS0YHwMMEgAoMgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'parallaxModelChampagne', filename: 'model_champagne.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQmEgIws_DgYLFx9bRT1CMjRXOAFULBkgHAcJGj0sK28ZFXcYRDIxZxQgKwQ7Hwc4CC0PCCIAayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png' },
  { assetKey: 'parallaxModelSapphire', filename: 'model_sapphire.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQxogIws_DCAgYQYODm5HAS5CHxshPREoMQMPIxssK28zFXcYRDIxZxQlCDJDGyYGAB0UNyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'parallaxModelEvening', filename: 'model_evening.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQx4gIws_O1oKLgQqYG1FcD50YB9BDAgZZRsvCj0sK28jFXcYRDIxZxQmQTQJPAQPXTASMixpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  // Landing transparent RGBA ghost-mannequin dress cutouts (864x1152 PNG, hosted in ProTalk Cloud Storage)
  { assetKey: 'parallaxDressChampagne', filename: 'parallaxDressChampagne.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVzwgIxwOMAk4GwoAQGttCxZ5KzMfIRYrBiAxNC0sKyNkUncYRDIxZRQnDRUXHjwSKyotORJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'parallaxDressSapphire', filename: 'parallaxDressSapphire.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVzAgIxwJLSERCSQIUDEHdVdqCCcrIjc7OTgLBgssK2kZUncYRDIxZRQnDXcwLms8VgouAyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'parallaxDressEvening', filename: 'parallaxDressEvening.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVzQgIxwIMAcMLGAWRjxyGTUGAxI1IBxhBTlSKj0sK2kzUncYRDIxZRQlGDUWLyc7FABsOxJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  // Landing transparent-edge interior PNGs (compressed 1024x576 RGBA PNG, hosted in ProTalk Cloud Storage)
  { assetKey: 'interiorBase', filename: 'interior_base.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQxIgIws_PxkmKxxXdDZSNTBjNS4bIzcXJQRWLi0sK24ZFXcYRDIxZxQnOxBObjsFBRwjFDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'interiorChampagne', filename: 'interior_champagne.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQxYgIws_NCgPCj4sWzdWAywKIjMdFDFoGjApMz0sK24jFXcYRDIxZxQmGj9JNH8gPWgdPixpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'interiorSapphire', filename: 'interior_sapphire.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQwogIws_Ll0GAQQodDJdEVQBZSRIfRhvHQsrdhssK25kFXcYRDIxZxQgFRZIYGMjJwFqKxJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'interiorEvening', filename: 'interior_evening.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQw4gIws_Iz4RAAAEQS5ADwVkKRQPMEsQHwoodz0sK2EZFXcYRDIxZxQgTQovFRMpAScUAx1tayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png' },
  // 4 Atelier arch hall backgrounds (compressed 640x853 PNG, hosted in ProTalk Cloud Storage)
  { assetKey: 'hallWardrobeBg', filename: 'hall_wardrobe_bg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQwIgIws_bgcQBigWQBJgASYFaD4zAjciKBkrcj0sK2EzFXcYRDIxZxQlJj0VKiEZVXMDJyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'hallBeautyBg', filename: 'hall_beauty_bg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQzwgIws_YkAuGgIoWSlwDA9kASdOdk0HBhknPS0sK2EjFXcYRDIxZxQgJhM3ER86LHJiHBJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'hallFittingBg', filename: 'hall_fitting_bg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQzAgIwt1GDo-GicRYjRBAgVWCR1OcwMBYQsqIS0sK2FkFXcYRDIxZxQgCgkOKGQ5IysTPAJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'hallStylistBg', filename: 'hall_stylist_bg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQzQgIwt1HSEQbxlQWThGJRtfByAfCywiEFsccBssK2AZFXcYRDIxZxQnC3wYPh4nHjRoCQJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  // 4 Atelier arch hall transparent foreground parallax layers (compressed 540x720 RGBA PNG, hosted in ProTalk Cloud Storage)
  { assetKey: 'hallWardrobeFg', filename: 'hall_wardrobe_fg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQyggIwt1ERwyIT0pQx5dP1F9OHkxF0w3JwchaD0sK2AzFXcYRDIxZxQnLiwXDwMDIyA9DBJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'hallBeautyFg', filename: 'hall_beauty_fg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQywgIwt1FwccGyE6WihefisCFToqHB41IVBTNj0sK2AjFXcYRDIxZxQmEX05ERcrFx01JgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'hallFittingFg', filename: 'hall_fitting_fg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQyAgIwt1FQEgGxEYQi9YCjcFAiMQaB51CDctAgssK2BkFXcYRDIxZxQlGCojbyINCggFNDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'hallStylistFg', filename: 'hall_stylist_fg.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQ2kgIwt1C1k-FxcYARV0NxkCYi4jaBVoOz0BBz0sK3QzFXcYRDIxZxQnMWg2aA0bNhcUXyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  // 5 Step-by-step guide images featuring model ИИрка (compressed progressive JPG, hosted in ProTalk Cloud Storage)
  { assetKey: 'guideStep1Angles', filename: 'guide_step1_angles.jpg', localPath: '', url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHQ20gIxQvEyQAKRwRWmBvMQ1fKXswKVcbYDgCHS0sKzoBOEQeAzIxZxQmCgZMMjkfVjAZPzkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg' },
  { assetKey: 'guideStep2aWardrobe', filename: 'guide_step2a_wardrobe.jpg', localPath: '', url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHQ2EgIxQvEQAdATAnYD8YLzcDPR43Jyk2HzwmIy0sKzo7OEQeAzIxZxQgPyoCKxkdEgRiJjkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg' },
  { assetKey: 'guideStep2bBoutique', filename: 'guide_step2b_boutique.jpg', localPath: '', url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHVxogIxQvFB0cEyJWXz9ZIDJEHj43FQkKGQNcDRssKzorOEQeAzIxZxQnAwc0CwACCydqXR8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg' },
  { assetKey: 'guideStep3AiPick', filename: 'guide_step3_ai_pick.jpg', localPath: '', url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHVx4gIxQvCh0vI2ApXhRxPAJGNxI3DC8UalAPIRssKz0ROEQeAzIxZxQlMCMCbjQOPCwMCB8cEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg' },
  { assetKey: 'guideStep4Collage', filename: 'guide_step4_collage.jpg', localPath: '', url: 'https://file.pro-talk.ru/tgf/GTUpJwQ9JCkYKlJzP2IIL1oQCjoHVxIgIxQvCA9aMT4McxpTFBhUJXMUNyIpJVBSKQssKz0BOEQeAzIxZxQmADwCEz8_FXZuPjkcEyNBEHQHUlkQCgN1PyQuUVZ0b1RQYGVbAGN0ByldPwcLdD9oPDIlcwwLUG4IDkY3BDcZWzg5GwMOFhUjJTkmQFlpYlAHaQZwVAtoe0E.jpg' },
  // 6 Beauty Passport cleaned transparent RGBA module PNGs (512x512, v2 defringed, ProTalk Cloud Storage)
  { assetKey: 'beautyModPhoto', filename: 'beauty_mod_photo_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOx4gI1wEDi9cE2AlYh1kL1FBPggBfCwvC1kgID0sK2BlO3cYRDIxaxQnFAc3KQIlCh8cVTxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyModHairColor', filename: 'beauty_mod_hair_color_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOxIgI1wEOAYqHmU1Qhx2DhtiYglOEQ4sOVAvDQssK3QgO3cYRDIxaxQlPyc_PyEqNHFpVTxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyModHaircut', filename: 'beauty_mod_haircut_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOxYgI1wEMgAiFipTfjt-KDh3PB02Mk4UOFgHGi0sK3RlO3cYRDIxaxQgFQQ7HR4xLHNvFQUIayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png' },
  { assetKey: 'beautyModMakeup', filename: 'beauty_mod_makeup_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOwogI1wENBU-FQMlfjtYDzJROHtIAQpuZhs7chssKwYeO3cYRDIxaxQnAAQ7HQVQNHIqOBgcayB3JUl_UwNkckF8TWFkUiUEEgIGFSBTc2lbHCAEBy1BciA0IgZVNCIEASswJEIXcg0gTi1mSHVKamNYV3NvVFFpag.png' },
  { assetKey: 'beautyModCare', filename: 'beauty_mod_care_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOw4gI1wEKSYkbTRQeT0MJwVTFhkzHA0wNz0nCS0sKwYgO3cYRDIxaxQmCCQWahAkPh8oWyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyModLight', filename: 'beauty_mod_light_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOwIgI1wEIx0fLTBaVy0HISt5HwA7Blc_YTkdAy0sKwZlO3cYRDIxaxQmQQIoDzwcCB0wXDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  // 10 Beauty close-up live try-on portraits featuring ИИрка (600x800 RGBA PNG, head/neck/shoulders, pixel-locked)
  { assetKey: 'beautyModelBase', filename: 'beauty_model_base_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOzwgI1wEYgdROhUBbAlZdStnMgcMckIZYhtcERssLC0lI3UoBX8GYQApDBVKFRMpBQ8MMixpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyHairBeige', filename: 'beauty_hair_beige_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOzAgI1wHHT04F2AkfWFRdDhBaCVKLiIRCzIjBi0sKxgwAXcYRDIxaxQlNQtIHDstNDEgQCxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyHairHoney', filename: 'beauty_hair_honey_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOyggI1wHCCUkGwQzdGl-LCJqCS8UJEo0FD4BKi0sKxggAXcYRDIxaxQmQDUyMmoHHgguDDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyHairChocolate', filename: 'beauty_hair_chocolate_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOywgI1wHOCkZKSIwWCN3CzACYQIVJx4BKB49IwssKxhlAXcYRDIxaxQlNCY3FCQyU3dpPCxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyHairChampagne', filename: 'beauty_hair_champagne_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOyAgI1wHNwErKzAhaTpPdilACTItMkwRDQVVIi0sKxseAXcYRDIxaxQmSiMXCwg6UgIwXgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyHairEspresso', filename: 'beauty_hair_espresso_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGO2kgI1wHLicFbn8rAB5eCRUKFAA-ABMzaxAsKD0sKxswAXcYRDIxaxQlVB0_IWYJFz8sIhJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyMakeupDayRose', filename: 'beauty_makeup_day_rose_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGO20gI1wHa10AMmMtYjBFIyxxCC8vfQ4-ZFE0DhssKxtlAXcYRDIxaxQlKDBMLDteETZsLDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyMakeupDayPeach', filename: 'beauty_makeup_day_peach_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGO2EgI1wHdz8Qbz0ldTdfI0wCaTE3dDEgKhFJCAssKxowAXcYRDIxaxQmEho-EjYCNS89HDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyMakeupEveBerry', filename: 'beauty_makeup_eve_berry_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOBogI1wGHTsGBhc4ciFcKQRnNDI3FVc9FwcnAy0sKxogAXcYRDIxaxQnPwgUDCRFERYqDyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
  { assetKey: 'beautyMakeupEveBronze', filename: 'beauty_makeup_eve_bronze_v2.png', localPath: '', url: 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoGOB4gI1wGFAQjFQJXXmxkBS97BB4VCDkXKi8RMxssKxplAXcYRDIxaxQlITQUGiodMz1jNyxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png' },
];

export const PROTALK_SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS file_folders (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    parent_id INT8 REFERENCES file_folders(id),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS file_storage (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    folder_id INT8 REFERENCES file_folders(id),
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT 'application/octet-stream'::text,
    size_bytes INT8 NOT NULL DEFAULT 0,
    size_formatted TEXT,
    preserve_alpha BOOL NOT NULL DEFAULT true,
    target_table TEXT,
    target_column TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_users (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    uid TEXT UNIQUE,
    role TEXT NOT NULL DEFAULT 'model',
    email TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    avatar_url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `ALTER TABLE siims_users ADD COLUMN IF NOT EXISTS uid TEXT UNIQUE;`,
  `ALTER TABLE siims_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'model';`,
  `UPDATE siims_users SET role = 'super_admin' WHERE uid = '98729076058';`,
  `UPDATE siims_users SET role = 'model' WHERE uid IS DISTINCT FROM '98729076058' AND (role IS NULL OR role = '');`,
  `ALTER TABLE siims_users ADD COLUMN IF NOT EXISTS balance_iirki INT NOT NULL DEFAULT 300;`,
  `ALTER TABLE siims_users ADD COLUMN IF NOT EXISTS referred_by_uid TEXT;`,
  `ALTER TABLE siims_users ADD COLUMN IF NOT EXISTS referral_bonus_granted BOOL NOT NULL DEFAULT false;`,
  `CREATE TABLE IF NOT EXISTS siims_password_resets (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    user_id INT8 NOT NULL REFERENCES siims_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOL NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_transactions (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    user_id INT8 NOT NULL REFERENCES siims_users(id) ON DELETE CASCADE,
    uid TEXT NOT NULL DEFAULT '',
    amount INT NOT NULL,
    balance_after INT NOT NULL,
    tx_type TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    meta JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_daily_usage (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    user_id INT8 NOT NULL REFERENCES siims_users(id) ON DELETE CASCADE,
    usage_date TEXT NOT NULL,
    free_generations_used INT NOT NULL DEFAULT 0,
    free_recognitions_used INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, usage_date)
  );`,
  `CREATE TABLE IF NOT EXISTS siims_wardrobe_items (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    user_id INT8 NOT NULL REFERENCES siims_users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    image_url TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '',
    season TEXT NOT NULL DEFAULT 'Всесезонный',
    brand TEXT NOT NULL DEFAULT '',
    ai_description TEXT NOT NULL DEFAULT '',
    ai_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    recognition_source TEXT NOT NULL DEFAULT 'preview',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_looks (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    user_id INT8 NOT NULL REFERENCES siims_users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    occasion TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    item_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    makeup_note TEXT NOT NULL DEFAULT '',
    hairstyle_note TEXT NOT NULL DEFAULT '',
    result_image_url TEXT NOT NULL,
    stylist_summary TEXT NOT NULL DEFAULT '',
    generation_source TEXT NOT NULL DEFAULT 'preview',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_prompts (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    prompt_template TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_assets (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    asset_key TEXT UNIQUE NOT NULL,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    local_path TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS siims_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `CREATE TABLE IF NOT EXISTS logs (
    id bigint generated always as identity primary key,
    channel_id text,
    user_social_id text,
    user_message text,
    bot_reply text,
    channel_name text,
    bot_id text,
    llm text,
    api_key text,
    tokens_total numeric,
    tokens_in_source numeric,
    tokens_out_source numeric,
    function_error text,
    function_call_params text,
    server_name text,
    tokens_user numeric,
    created_at timestamptz default now(),
    rub NUMERIC(12, 4) NOT NULL DEFAULT 0
  );`,
  `ALTER TABLE logs ADD COLUMN IF NOT EXISTS rub NUMERIC(12, 4) NOT NULL DEFAULT 0;`,
  `ALTER TABLE siims_looks ADD COLUMN IF NOT EXISTS ai_model TEXT NOT NULL DEFAULT '829';`,
  `ALTER TABLE siims_looks ADD COLUMN IF NOT EXISTS aspect_ratio TEXT NOT NULL DEFAULT '4:5';`,
  `ALTER TABLE siims_looks ADD COLUMN IF NOT EXISTS background_mode TEXT NOT NULL DEFAULT 'opaque';`,
  `ALTER TABLE siims_looks ADD COLUMN IF NOT EXISTS output_format TEXT NOT NULL DEFAULT 'jpg';`,
  `ALTER TABLE siims_looks ADD COLUMN IF NOT EXISTS collage_config JSONB NOT NULL DEFAULT '{}'::jsonb;`,
  `ALTER TABLE siims_looks ADD COLUMN IF NOT EXISTS task_id TEXT NOT NULL DEFAULT '';`,
  `CREATE TABLE IF NOT EXISTS siims_beauty_reports (
    id INT8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY NOT NULL,
    user_id INT8 NOT NULL REFERENCES siims_users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Паспорт визуального стиля',
    selfie_url TEXT NOT NULL,
    poster_image_url TEXT NOT NULL DEFAULT '',
    intake_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    report_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    source TEXT NOT NULL DEFAULT 'preview',
    aspect_ratio TEXT NOT NULL DEFAULT '3:4',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );`,
  `UPDATE siims_assets
   SET url = 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHQm0gIws_FVU8E2JPZxcEczN-OCU7PzUqBAU3cAssK2xkFXcYRDIxZxQnKS0YHwMMEgAoMgJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
       filename = 'model_base.png',
       updated_at = NOW()
   WHERE asset_key = 'parallaxModelBase'
     AND url = 'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHVwIgIxwPKzcQFSpUfgZZCjJLJhMAJjwtEAoIMT0sKyMjUncYRDIxZRQnQAkbPj1QPSIiJAJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png';`,
];

export const PROTALK_POSTGRES_DDL = PROTALK_SCHEMA_STATEMENTS.join('\n\n');

export function toPublicUser(user: DbUser): PublicUser {
  return {
    id: user.id,
    uid: user.uid,
    role: resolveUserRole(user.uid, user.role),
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    balanceIirki: Number(user.balanceIirki ?? 0),
    referredByUid: user.referredByUid ?? null,
    createdAt: user.createdAt,
  };
}
