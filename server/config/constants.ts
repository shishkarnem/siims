export const WARDROBE_CATEGORIES = [
  'portrait',
  'outerwear',
  'tops',
  'bottoms',
  'dresses',
  'shoes',
  'accessories',
  'makeup',
  'hairstyle',
] as const;

export type WardrobeCategory = (typeof WARDROBE_CATEGORIES)[number];

export const CATEGORY_LABELS_RU: Record<WardrobeCategory, string> = {
  portrait: 'Мои фото',
  outerwear: 'Верхняя одежда',
  tops: 'Топы и блузы',
  bottoms: 'Брюки и юбки',
  dresses: 'Платья',
  shoes: 'Обувь',
  accessories: 'Аксессуары',
  makeup: 'Макияж',
  hairstyle: 'Прически',
};

export const SEASON_LABELS_RU = [
  'Всесезонный',
  'Весна',
  'Лето',
  'Осень',
  'Зима',
] as const;

export const MAX_IMAGE_DATA_URL_BYTES = 4 * 1024 * 1024;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

export const MAX_TOTAL_REFERENCES = 14;
export const MAX_LOOK_WARDROBE_ITEMS = 13; // 1 фото пользователя + до 13 предметов = 14

export const IIRKI_SIGNUP_BONUS = 300;
export const IIRKI_REFERRAL_BONUS = 300;
export const IIRKI_GENERATION_COST = 10;
export const IIRKI_FREE_GENERATIONS_PER_DAY = 1;
export const IIRKI_STYLIST_COST = 1;
export const IIRKI_COLLAGE_COST = 1;
export const IIRKI_RECOGNITION_COST = 1;
export const IIRKI_FREE_RECOGNITIONS_PER_DAY = 10;
export const IIRKI_BEAUTY_ANALYSIS_COST = 10;

export const BANANA_MODEL_ID = 'nano-banana-3';
export const BANANA_MODEL_LABEL = 'Nano Banana 3';
export const BANANA_DEFAULT_TOKENS = 50000;
export const RUB_PER_10M_TOKENS = 300;

export const BANANA_ASPECT_RATIOS = [
  'auto',
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
  '1:4',
  '4:1',
  '1:8',
  '8:1',
] as const;

export type BananaAspectRatio = (typeof BANANA_ASPECT_RATIOS)[number];

export function computeCostRub(tokensTotal: number): number {
  const safeTokens = Number.isFinite(tokensTotal) && tokensTotal > 0 ? tokensTotal : 0;
  return Number(((safeTokens * RUB_PER_10M_TOKENS) / 10_000_000).toFixed(4));
}

const MSK_OFFSET_MS = 3 * 60 * 60 * 1000; // UTC+3 (Europe/Moscow has no DST)
const RESET_HOUR_MSK = 1; // 01:00 МСК

/**
 * Returns the active daily quota key (YYYY-MM-DD) that rolls over at 01:00 Europe/Moscow.
 */
export function getMoscowDateKey(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() - RESET_HOUR_MSK * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(shifted);
}

/**
 * Returns the ISO UTC timestamp of the next 01:00 Europe/Moscow reset.
 */
export function getNextMoscowResetIso(date: Date = new Date()): string {
  const nowMsk = new Date(date.getTime() + MSK_OFFSET_MS);
  const year = nowMsk.getUTCFullYear();
  const month = nowMsk.getUTCMonth();
  const day = nowMsk.getUTCDate();
  const hour = nowMsk.getUTCHours();

  const targetDay = hour >= RESET_HOUR_MSK ? day + 1 : day;
  const targetUtcMs = Date.UTC(year, month, targetDay, RESET_HOUR_MSK, 0, 0, 0) - MSK_OFFSET_MS;
  return new Date(targetUtcMs).toISOString();
}
