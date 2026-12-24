import type { AvatarModelMeta } from '../avatarTypes';

const DB_NAME = 'siims_avatar3d_cache_v1';
const STORE_NAME = 'models';

interface CachedModelRecord {
  cacheKey: string;
  modelId: string;
  version: string;
  sizeBytes: number;
  savedAt: number;
  buffer: ArrayBuffer;
}

export interface LoadModelProgress {
  phase: 'cache' | 'signing' | 'downloading' | 'parsing';
  percent: number;
  loadedMb?: number;
  totalMb?: number;
}

export interface LoadedAvatarBinary {
  buffer: ArrayBuffer;
  fromCache: boolean;
  s3ExpiresHuman?: string;
}

function makeCacheKey(model: AvatarModelMeta): string {
  return `${model.id}@${model.version}`;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'cacheKey' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromCache(cacheKey: string): Promise<ArrayBuffer | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(cacheKey);
      req.onsuccess = () => {
        const record = req.result as CachedModelRecord | undefined;
        resolve(record?.buffer ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    } finally {
      db.close();
    }
  });
}

async function writeToCache(
  model: AvatarModelMeta,
  buffer: ArrayBuffer
): Promise<boolean> {
  const db = await openCacheDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: CachedModelRecord = {
        cacheKey: makeCacheKey(model),
        modelId: model.id,
        version: model.version,
        sizeBytes: buffer.byteLength,
        savedAt: Date.now(),
        buffer,
      };
      store.put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    } finally {
      db.close();
    }
  });
}

export async function listCachedModelIds(): Promise<string[]> {
  const db = await openCacheDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        const keys = (req.result as string[]).map((k) => k.split('@')[0]);
        resolve(Array.from(new Set(keys)));
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    } finally {
      db.close();
    }
  });
}

export async function clearAllCachedModels(): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    } finally {
      db.close();
    }
  });
}

async function downloadWithProgress(
  url: string,
  expectedMb: number,
  signal: AbortSignal,
  onProgress?: (p: LoadModelProgress) => void
): Promise<ArrayBuffer> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Не удалось скачать 3D-файл (HTTP ${res.status}).`);
  }
  const headerLen = Number(res.headers.get('content-length') || '0');
  const totalBytes = headerLen > 0 ? headerLen : Math.round(expectedMb * 1024 * 1024);

  if (!res.body) {
    const buf = await res.arrayBuffer();
    onProgress?.({
      phase: 'downloading',
      percent: 100,
      loadedMb: buf.byteLength / 1048576,
      totalMb: buf.byteLength / 1048576,
    });
    return buf;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      const pct = Math.min(99, Math.round((received / Math.max(1, totalBytes)) * 100));
      onProgress?.({
        phase: 'downloading',
        percent: pct,
        loadedMb: received / 1048576,
        totalMb: totalBytes / 1048576,
      });
    }
  }

  const merged = new Uint8Array(received);
  let offset = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    merged.set(chunks[i], offset);
    offset += chunks[i].byteLength;
  }
  return merged.buffer;
}

export async function loadAvatarBinary(
  model: AvatarModelMeta,
  signal: AbortSignal,
  onProgress?: (p: LoadModelProgress) => void
): Promise<LoadedAvatarBinary> {
  const key = makeCacheKey(model);

  onProgress?.({ phase: 'cache', percent: 5 });
  const cachedBuffer = await readFromCache(key);
  if (cachedBuffer && cachedBuffer.byteLength > 100_000) {
    onProgress?.({ phase: 'parsing', percent: 98 });
    return { buffer: cachedBuffer, fromCache: true };
  }

  // Request temporary 60-min S3 direct link from our allowlisted backend endpoint
  onProgress?.({ phase: 'signing', percent: 10 });
  const signRes = await fetch(`/api/avatar3d/model/${encodeURIComponent(model.id)}/url`, {
    signal,
  });
  const signData = (await signRes.json().catch(() => ({}))) as {
    url?: string;
    expiresHuman?: string;
    error?: string;
  };
  if (!signRes.ok || !signData.url) {
    throw new Error(
      signData.error || 'Не удалось получить временную ссылку на 3D-модель в S3.'
    );
  }

  const buffer = await downloadWithProgress(signData.url, model.sizeMb, signal, onProgress);

  // Store copy in IndexedDB so future opens & redeploys load instantaneously (0 ms)
  await writeToCache(model, buffer.slice(0));

  onProgress?.({ phase: 'parsing', percent: 99 });
  return {
    buffer,
    fromCache: false,
    s3ExpiresHuman: signData.expiresHuman,
  };
}
