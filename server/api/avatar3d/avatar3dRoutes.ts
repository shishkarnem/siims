import { Router } from 'express';

export interface AvatarModelSource {
  id: string;
  label: string;
  subtitle: string;
  family: 'rocketbox' | 'mpfb';
  license: 'MIT' | 'CC0';
  sizeMb: number;
  version: string;
  sourceUrl: string;
  hasAnimations: boolean;
  hasOutfits: boolean;
  morphCount: number;
}

const ROCKETBOX_BASE =
  'https://raw.githubusercontent.com/memoriesrohit/avatar-studio/main/models';

export const AVATAR_MODEL_CATALOG: AvatarModelSource[] = [
  {
    id: 'sophia',
    label: 'Sophia',
    subtitle: 'Деловой силуэт · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 10.6,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/sophia_formal.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'emma',
    label: 'Emma',
    subtitle: 'Повседневный образ · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 12.1,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/emma_casual.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'mia',
    label: 'Mia',
    subtitle: 'Smart casual · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 13.4,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/mia_smart.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'olivia',
    label: 'Olivia',
    subtitle: 'Smart casual · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 12.7,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/olivia_smart.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'priya',
    label: 'Priya',
    subtitle: 'Повседневный образ · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 12.9,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/priya_casual.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'aisha',
    label: 'Aisha',
    subtitle: 'Деловой силуэт · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 12.1,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/aisha_formal.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'mei',
    label: 'Mei',
    subtitle: 'Повседневный образ · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 13.2,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/mei_casual.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'hannah',
    label: 'Hannah',
    subtitle: 'Повседневный образ · 13 анимаций · 52 эмоции',
    family: 'rocketbox',
    license: 'MIT',
    sizeMb: 11.6,
    version: '1.0',
    sourceUrl: `${ROCKETBOX_BASE}/hannah_casual.glb`,
    hasAnimations: true,
    hasOutfits: true,
    morphCount: 52,
  },
  {
    id: 'mpfb',
    label: 'MPFB2 (CC0)',
    subtitle: 'Blender MakeHuman · ресницы · брови · 66 эмоций',
    family: 'mpfb',
    license: 'CC0',
    sizeMb: 35.1,
    version: '1.0',
    sourceUrl:
      'https://raw.githubusercontent.com/met4citizen/TalkingHead/main/avatars/mpfb.glb',
    hasAnimations: false,
    hasOutfits: false,
    morphCount: 66,
  },
];

const MODEL_MAP = new Map<string, AvatarModelSource>(
  AVATAR_MODEL_CATALOG.map((m) => [m.id, m])
);

const S3F_ENDPOINT = 'https://file.pro-talk.ru/s3f';
const S3_REFRESH_BUFFER_MS = 5 * 60 * 1000;

interface CachedS3Entry {
  url: string;
  key: string;
  storage: string;
  expiresAtMs: number;
  expiresHuman: string;
}

const s3Cache = new Map<string, CachedS3Entry>();
const inFlightUploads = new Map<string, Promise<CachedS3Entry>>();

async function uploadToS3WithOneHourTtl(model: AvatarModelSource): Promise<CachedS3Entry> {
  const form = new FormData();
  form.append('url', model.sourceUrl);
  form.append('ttl', '1h');
  form.append('storage', 's01');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  try {
    const response = await fetch(S3F_ENDPOINT, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`ProTalk S3 вернул ${response.status}: ${text.slice(0, 180)}`);
    }
    const payload = (await response.json()) as {
      url?: string;
      key?: string;
      storage?: string;
      expires_at?: number;
      expires_human?: string;
      ttl_seconds?: number;
    };
    if (!payload.url || !/^https?:\/\//i.test(payload.url)) {
      throw new Error('ProTalk S3 не вернул прямую ссылку на модель.');
    }
    const ttlMs =
      typeof payload.ttl_seconds === 'number' && payload.ttl_seconds > 0
        ? Math.min(payload.ttl_seconds * 1000, 3_600_000)
        : 3_600_000;
    const expiresAtMs =
      typeof payload.expires_at === 'number' && payload.expires_at > 0
        ? payload.expires_at * 1000
        : Date.now() + ttlMs;

    return {
      url: payload.url,
      key: String(payload.key || ''),
      storage: String(payload.storage || 's01'),
      expiresAtMs,
      expiresHuman: String(payload.expires_human || ''),
    };
  } finally {
    clearTimeout(timeout);
  }
}

export const avatar3dRouter = Router();

avatar3dRouter.get('/models', (_req, res) => {
  res.json({
    models: AVATAR_MODEL_CATALOG.map(
      ({ sourceUrl: _hidden, ...publicMeta }) => publicMeta
    ),
  });
});

avatar3dRouter.get('/model/:modelId/url', async (req, res) => {
  const modelId = String(req.params.modelId || '').toLowerCase().trim();
  const model = MODEL_MAP.get(modelId);
  if (!model) {
    res.status(404).json({ error: 'Неизвестная 3D-модель.' });
    return;
  }

  const now = Date.now();
  const cached = s3Cache.get(model.id);
  if (cached && cached.expiresAtMs - now > S3_REFRESH_BUFFER_MS) {
    res.json({
      id: model.id,
      version: model.version,
      sizeMb: model.sizeMb,
      url: cached.url,
      expiresAt: cached.expiresAtMs,
      expiresHuman: cached.expiresHuman,
      cachedOnServer: true,
    });
    return;
  }

  let pending = inFlightUploads.get(model.id);
  if (!pending) {
    pending = uploadToS3WithOneHourTtl(model)
      .then((entry) => {
        s3Cache.set(model.id, entry);
        return entry;
      })
      .finally(() => {
        inFlightUploads.delete(model.id);
      });
    inFlightUploads.set(model.id, pending);
  }

  try {
    const entry = await pending;
    res.json({
      id: model.id,
      version: model.version,
      sizeMb: model.sizeMb,
      url: entry.url,
      expiresAt: entry.expiresAtMs,
      expiresHuman: entry.expiresHuman,
      cachedOnServer: false,
    });
  } catch (err) {
    console.error(`Ошибка подготовки 3D-модели ${model.id} в S3:`, err);
    res.status(502).json({
      error:
        err instanceof Error
          ? `Не удалось подготовить 3D-модель в временном хранилище S3: ${err.message}`
          : 'Не удалось подготовить 3D-модель в временном хранилище S3.',
    });
  }
});
