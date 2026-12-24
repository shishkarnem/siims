import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { env } from './server/config/env.ts';
import { dbRepository, initDatabase } from './server/db/postgresClient.ts';
import { syncLocalAssetsToProTalk } from './server/services/fileStorageService.ts';
import { authRouter } from './server/api/authRoutes.ts';
import { wardrobeRouter } from './server/api/wardrobeRoutes.ts';
import { studioRouter } from './server/api/studioRoutes.ts';
import { stylistRouter } from './server/api/stylistRoutes.ts';
import { adminRouter } from './server/api/adminRoutes.ts';
import { avatar3dRouter } from './server/api/avatar3d/avatar3dRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  const dbMode = await initDatabase();

  if (dbMode === 'protalk-proxy' && env.protalkUploadToken) {
    syncLocalAssetsToProTalk(false).catch((err) => {
      console.error('Предупреждение автосинхронизации ассетов:', err);
    });
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, databaseMode: dbMode });
  });

  app.get('/api/assets', async (_req, res) => {
    try {
      const assets = await dbRepository.getAssetUrlMap();
      res.json({ assets });
    } catch (err) {
      console.error('Ошибка получения ассетов:', err);
      res.status(500).json({ error: 'Не удалось загрузить ссылки на изображения.' });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/wardrobe', wardrobeRouter);
  app.use('/api/studio', studioRouter);
  app.use('/api/stylist', stylistRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/avatar3d', avatar3dRouter);

  if (env.nodeEnv === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheets = new Map();
export function updateStyle(id, content) {
  let el = sheets.get(id);
  if (!el) {
    el = document.createElement('style');
    el.setAttribute('type', 'text/css');
    el.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(el);
    sheets.set(id, el);
  }
  el.textContent = content;
}
export function removeStyle(id) {
  const el = sheets.get(id);
  if (el) {
    el.remove();
    sheets.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Siims сервер запущен на порту ${env.port} (режим БД: ${dbMode})`);
  });
}

startServer().catch((err) => {
  console.error('Критическая ошибка запуска сервера:', err);
  process.exit(1);
});
