import fs from 'fs/promises';
import path from 'path';
import { getRuntimeProTalkConfig } from '../config/runtimeConfig.ts';
import { isDataImageUrl, isSafeExternalApiBase } from '../utils/validators.ts';
import { dbRepository, isDatabasePersistent } from '../db/postgresClient.ts';
import { DEFAULT_LOCAL_ASSETS } from '../db/postgresSchema.ts';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extensionForMime(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function mimeForFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export interface StoredImageResult {
  url: string;
  mode: 'protalk-storage' | 'url' | 'preview';
}

async function uploadBufferToProTalk(input: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  targetTable: string;
  targetColumn: string;
}): Promise<string> {
  const cfg = await getRuntimeProTalkConfig();
  if (!cfg.uploadToken) {
    throw new Error('Не задан токен загрузки файлов в хранилище.');
  }
  if (!isSafeExternalApiBase(cfg.fileUploadUrl)) {
    throw new Error('Некорректный адрес хранилища файлов.');
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(input.buffer)], { type: input.mimeType });
  formData.append('file', blob, input.filename);

  const response = await fetch(cfg.fileUploadUrl, {
    method: 'POST',
    headers: {
      'X-Upload-Token': cfg.uploadToken,
      'X-Preserve-Alpha': 'true',
    },
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || typeof data.url !== 'string' || !data.url.startsWith('https://')) {
    throw new Error(data.error || 'Не удалось загрузить файл в ProTalk Storage.');
  }

  try {
    await dbRepository.recordFileStorage({
      filename: input.filename,
      url: data.url,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.byteLength,
      sizeFormatted: formatBytes(input.buffer.byteLength),
      targetTable: input.targetTable,
      targetColumn: input.targetColumn,
    });
  } catch (err) {
    console.error('Предупреждение: файл загружен, но запись в file_storage не удалась:', err);
  }

  return data.url;
}

/**
 * Uploads Data URL images to ProTalk Storage (https://file.pro-talk.ru/tgf)
 * and records metadata in file_storage. Never persists Base64 into PostgreSQL.
 */
export async function resolveImageForPersistence(input: {
  imageUrl: string;
  filenamePrefix: string;
  targetTable: 'siims_wardrobe_items' | 'siims_users' | 'siims_looks';
  targetColumn: 'image_url' | 'avatar_url' | 'result_image_url';
  dbActive: boolean;
}): Promise<StoredImageResult> {
  const { imageUrl, filenamePrefix, targetTable, targetColumn, dbActive } = input;

  if (!isDataImageUrl(imageUrl)) {
    return { url: imageUrl, mode: 'url' };
  }

  const cfg = await getRuntimeProTalkConfig();
  if (!cfg.uploadToken) {
    if (dbActive) {
      throw new Error('Хранилище изображений временно не настроено. Обратитесь к администратору.');
    }
    return { url: imageUrl, mode: 'preview' };
  }

  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageUrl);
  if (!match) {
    throw new Error('Некорректный формат изображения.');
  }
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  const filename = `${filenamePrefix}-${Date.now()}.${extensionForMime(mimeType)}`;

  const uploadedUrl = await uploadBufferToProTalk({
    buffer,
    filename,
    mimeType,
    targetTable,
    targetColumn,
  });

  return { url: uploadedUrl, mode: 'protalk-storage' };
}

function detectImageMime(buffer: Buffer, contentTypeHeader: string | null, url: string): string {
  if (buffer.byteLength >= 8) {
    // PNG magic bytes: 89 50 4E 47
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return 'image/png';
    }
    // JPEG magic bytes: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }
    // WebP magic bytes: RIFF....WEBP
    if (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer.byteLength >= 12 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return 'image/webp';
    }
  }
  const ct = (contentTypeHeader || '').toLowerCase().split(';')[0].trim();
  if (ct === 'image/png' || ct === 'image/webp' || ct === 'image/jpeg') {
    return ct;
  }
  if (ct === 'image/jpg') return 'image/jpeg';
  return mimeForFilename(url.split('?')[0] || '');
}

/**
 * Downloads a temporary image URL returned by an AI model and uploads it
 * into our permanent ProTalk Storage so the full permanent URL is saved in PostgreSQL.
 */
export async function mirrorRemoteImageToStorage(input: {
  sourceUrl: string;
  filenamePrefix: string;
  targetTable: 'siims_looks' | 'siims_wardrobe_items';
  targetColumn: 'result_image_url' | 'image_url';
  preferredFormat?: 'png' | 'jpg';
}): Promise<StoredImageResult> {
  const { sourceUrl, filenamePrefix, targetTable, targetColumn, preferredFormat } = input;
  if (!sourceUrl || !/^https:\/\//i.test(sourceUrl)) {
    return { url: sourceUrl, mode: 'url' };
  }

  const cfg = await getRuntimeProTalkConfig();
  if (!cfg.uploadToken) {
    throw new Error('Хранилище изображений не настроено — невозможно сохранить постоянную ссылку.');
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const downloadRes = await fetch(sourceUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'SiimsServer/1.0 (+https://siims.ru)',
          Accept: 'image/*,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(45_000),
      });
      if (!downloadRes.ok) {
        throw new Error(`Не удалось скачать сгенерированное изображение (HTTP ${downloadRes.status}).`);
      }

      const arrayBuf = await downloadRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.byteLength < 100) {
        throw new Error('Полученный файл изображения пуст или поврежден.');
      }

      const detectedMime = detectImageMime(buffer, downloadRes.headers.get('content-type'), sourceUrl);
      const ext =
        detectedMime === 'image/png'
          ? 'png'
          : detectedMime === 'image/webp'
            ? 'webp'
            : preferredFormat === 'png'
              ? 'png'
              : 'jpg';
      const filename = `${filenamePrefix}-${Date.now()}.${ext}`;

      const permanentUrl = await uploadBufferToProTalk({
        buffer,
        filename,
        mimeType: detectedMime,
        targetTable,
        targetColumn,
      });

      return { url: permanentUrl, mode: 'protalk-storage' };
    } catch (err) {
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }

  const detail = lastError instanceof Error ? lastError.message : 'Ошибка переноса файла в хранилище';
  console.error('Ошибка постоянного сохранения сгенерированного изображения:', detail);
  throw new Error(`Изображение сгенерировано, но не удалось сохранить его в постоянное хранилище: ${detail}`);
}

export interface SyncAssetsResult {
  uploaded: number;
  skipped: number;
  failed: Array<{ assetKey: string; error: string }>;
  assets: Awaited<ReturnType<typeof dbRepository.listAssets>>;
}

/**
 * Safely uploads bundled images from src/assets/images to ProTalk Storage
 * (preserving PNG alpha channel) and updates URLs in siims_assets.
 */
export async function syncLocalAssetsToProTalk(
  force = false,
  deleteLocal = true
): Promise<SyncAssetsResult> {
  const imagesRoot = path.resolve(process.cwd(), 'src', 'assets', 'images');
  const existing = await dbRepository.listAssets();
  const existingByKey = new Map(existing.map((a) => [a.assetKey, a]));

  let uploaded = 0;
  let skipped = 0;
  const failed: Array<{ assetKey: string; error: string }> = [];

  const cfg = await getRuntimeProTalkConfig();
  for (const def of DEFAULT_LOCAL_ASSETS) {
    const current = existingByKey.get(def.assetKey);
    const relPath = (def.localPath || path.basename(def.filename)).replace(/^\/+/, '');
    const candidatePath = path.resolve(imagesRoot, relPath);
    const isSafePath = candidatePath.startsWith(imagesRoot + path.sep);
    const hasLocalFile =
      isSafePath &&
      Boolean(def.localPath) &&
      (await fs
        .access(candidatePath)
        .then(() => true)
        .catch(() => false));

    if (!force && !hasLocalFile && current && /^https:\/\//.test(current.url)) {
      skipped += 1;
      continue;
    }

    if (!cfg.uploadToken) {
      failed.push({ assetKey: def.assetKey, error: 'Не задан токен загрузки файлов' });
      continue;
    }

    try {
      if (!isSafePath) {
        throw new Error('Недопустимый путь к файлу.');
      }
      const buffer = await fs.readFile(candidatePath);
      const mimeType = mimeForFilename(def.filename);
      const uploadedUrl = await uploadBufferToProTalk({
        buffer,
        filename: def.filename,
        mimeType,
        targetTable: 'siims_assets',
        targetColumn: 'url',
      });

      await dbRepository.upsertAsset({
        assetKey: def.assetKey,
        filename: def.filename,
        url: uploadedUrl,
        localPath: '',
      });

      if (deleteLocal) {
        await fs.unlink(candidatePath).catch(() => {});
      }
      uploaded += 1;
    } catch (err) {
      failed.push({
        assetKey: def.assetKey,
        error: err instanceof Error ? err.message : 'Ошибка загрузки файла',
      });
    }
  }

  if (uploaded > 0 && isDatabasePersistent()) {
    console.log(`Синхронизировано изображений в ProTalk Storage: ${uploaded}`);
  }

  return {
    uploaded,
    skipped,
    failed,
    assets: await dbRepository.listAssets(),
  };
}
