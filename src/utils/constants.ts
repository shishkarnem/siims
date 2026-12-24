import type { WardrobeCategory } from '../types/wardrobe';

export const ASSETS = {
  luxuryCloset:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTRogIwIcKBUvNWcaUSwCNxV4GRkgcjVsYFBWCi0sKzZkAXcYRDIxZxQnLDUCMmU8Bi0iQDxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  salonLounge:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTR4gIwIcbSMZEztWYjNcdlhmIRw9FjM8PQQHCi0sKykZAXcYRDIxZxQlN3AUPAceDXAwWSxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  boutiqueAtelier:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTRIgIwIfETkFKCFaejhMEhtQZX9UDw4LYgJcDz0sKykzAXcYRDIxZxQgVBUKHAdfDHRvCjxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  goldWavesBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTRYgIwIfDR0uAxcKdBN2LRlaNi4oNEscOQIKdRssKykjAXcYRDIxZxQgTgNLPTxcHRxiGzxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  facetedGlassBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTQogIwIfOBsYaSMnBR0AKyYBGwoMJhAfOiwgLAssKylkAXcYRDIxZxQlIxQzGyokM2giOhJpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
  russianFrameBg:
    'https://file.pro-talk.ru/tgf/GgMpJwQ9JCkYKlJzP2IIL1oQCjoHTQ4gIwIfPB4EDTwsASl_E1N6AXMJKxMqOiceFj0sKygZAXcYRDIxZxQmHAgNHSdeUxQzCjxpFx5KYAd3VAtpck58TGITKSwqNCEaaBdSWAN0cDdUaXwjKQo2YxkcLDMfCh8mLHESdDodH2B7SXdLaGFeUXxjXVA.png',
} as const;

export const MAX_TOTAL_REFERENCES = 14;
export const MAX_LOOK_WARDROBE_ITEMS = 13;

export const PORTRAIT_PRESETS = [
  'В полный рост',
  'Портрет (анфас)',
  'Профиль',
  'Вид сзади',
  'Летний образ',
  'Вечерний образ',
  'Домашний образ',
  'Деловой образ',
] as const;

export const CATEGORY_OPTIONS: Array<{ value: WardrobeCategory; label: string }> = [
  { value: 'portrait', label: 'Мои фото' },
  { value: 'outerwear', label: 'Верхняя одежда' },
  { value: 'tops', label: 'Топы и блузы' },
  { value: 'bottoms', label: 'Брюки и юбки' },
  { value: 'dresses', label: 'Платья' },
  { value: 'shoes', label: 'Обувь' },
  { value: 'accessories', label: 'Аксессуары' },
  { value: 'makeup', label: 'Макияж' },
  { value: 'hairstyle', label: 'Прически' },
];

export const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'Все категории' },
  ...CATEGORY_OPTIONS,
];

export const SEASON_OPTIONS = [
  'Всесезонный',
  'Весна',
  'Лето',
  'Осень',
  'Зима',
];

export function getCategoryLabel(category: WardrobeCategory): string {
  return CATEGORY_OPTIONS.find((opt) => opt.value === category)?.label ?? category;
}
