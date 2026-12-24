import {
  DEFAULT_LOCAL_ASSETS,
  DEFAULT_PROMPTS,
  type DbAsset,
  type DbLogEntry,
  type DbLook,
  type DbPrompt,
  type DbResetToken,
  type DbUser,
  type DbWardrobeItem,
} from './postgresSchema.ts';
import { generateId } from '../utils/crypto.ts';

class PreviewMemoryStore {
  users: Map<string, DbUser> = new Map();
  usersByEmail: Map<string, string> = new Map();
  usersByUid: Map<string, string> = new Map();
  items: Map<string, DbWardrobeItem> = new Map();
  looks: Map<string, DbLook> = new Map();
  resets: Map<string, DbResetToken> = new Map();
  prompts: Map<string, DbPrompt> = new Map();
  assets: Map<string, DbAsset> = new Map();
  settings: Map<string, string> = new Map();
  logs: DbLogEntry[] = [];

  constructor() {
    const now = new Date().toISOString();
    DEFAULT_PROMPTS.forEach((p, idx) => {
      this.prompts.set(p.slug, {
        id: String(idx + 1),
        slug: p.slug,
        title: p.title,
        category: p.category,
        promptTemplate: p.promptTemplate,
        updatedAt: now,
      });
    });
    DEFAULT_LOCAL_ASSETS.forEach((a, idx) => {
      this.assets.set(a.assetKey, {
        id: String(idx + 1),
        assetKey: a.assetKey,
        filename: a.filename,
        url: a.url,
        localPath: '',
        updatedAt: now,
      });
    });
  }

  seedStarterItemsForUser(userId: string): void {
    const existing = Array.from(this.items.values()).some((item) => item.userId === userId);
    if (existing) return;

    const now = new Date().toISOString();
    const assetUrl = (key: string, fallback: string) => this.assets.get(key)?.url || fallback;

    const starters: Omit<DbWardrobeItem, 'id' | 'userId' | 'createdAt'>[] = [
      {
        title: 'Шелковое платье-миди «Лед»',
        category: 'dresses',
        imageUrl: assetUrl('silkDress', ''),
        color: 'Ледяной голубой',
        season: 'Всесезонный',
        brand: 'Личная коллекция',
        aiDescription: 'Струящееся платье миди из атласного шелка с драпировкой на талии и золотой застежкой.',
        aiTags: ['шелк', 'миди', 'вечерний', 'золото'],
        recognitionSource: 'preview',
      },
      {
        title: 'Жакет «Жемчужный» с золотыми пуговицами',
        category: 'outerwear',
        imageUrl: assetUrl('goldBlazer', ''),
        color: 'Жемчужно-белый',
        season: 'Весна',
        brand: 'Личная коллекция',
        aiDescription: 'Приталенный структурированный жакет с острыми лацканами и матовыми золотыми пуговицами.',
        aiTags: ['жакет', 'классика', 'деловой', 'капсула'],
        recognitionSource: 'preview',
      },
      {
        title: 'Дневной образ: волны и сияющий тон',
        category: 'hairstyle',
        imageUrl: assetUrl('casualLook', ''),
        color: 'Теплый каштановый',
        season: 'Всесезонный',
        brand: 'Эталон прически',
        aiDescription: 'Мягкие голливудские волны средней длины с деликатным объемом у корней и естественным сиянием кожи.',
        aiTags: ['укладка', 'волны', 'естественный', 'день'],
        recognitionSource: 'preview',
      },
      {
        title: 'Вечерний макияж «Сапфир и золото»',
        category: 'makeup',
        imageUrl: assetUrl('eveningLook', ''),
        color: 'Золотистый нюд',
        season: 'Всесезонный',
        brand: 'Эталон макияжа',
        aiDescription: 'Выразительный сияющий тон с акцентом на скулы, мягким золотистым хайлайтером и гладким пучком.',
        aiTags: ['вечерний', 'сияние', 'хайлайтер', 'пучок'],
        recognitionSource: 'preview',
      },
    ];

    for (const starter of starters) {
      const id = generateId();
      this.items.set(id, {
        ...starter,
        id,
        userId,
        createdAt: now,
      });
    }

    const lookId = generateId();
    this.looks.set(lookId, {
      id: lookId,
      userId,
      title: 'Деловое сияние в стекле',
      occasion: 'Встреча или презентация',
      avatarUrl: assetUrl('casualLook', ''),
      itemIds: Array.from(this.items.values())
        .filter((i) => i.userId === userId)
        .slice(0, 2)
        .map((i) => i.id),
      makeupNote: 'Натуральный сияющий тон и легкий блеск',
      hairstyleNote: 'Мягкие структурированные волны',
      resultImageUrl: assetUrl('casualLook', ''),
      stylistSummary: 'Сбалансированное сочетание жемчужного жакета и голубой шелковой базы с акцентом на золотую фурнитуру.',
      generationSource: 'preview',
      createdAt: now,
    });
  }
}

export const previewStore = new PreviewMemoryStore();
