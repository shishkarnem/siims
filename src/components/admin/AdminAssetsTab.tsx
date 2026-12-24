import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { adminApi, type AdminAsset } from '../../services/adminApi';
import { useAssets } from '../../context/AssetsContext';
import { GlassCard } from '../ui/GlassCard';
import { GlassModal } from '../ui/GlassModal';
import { GoldButton } from '../ui/GoldButton';
import { DbConfirmModal } from './database/DbConfirmModal';

interface AdminAssetsTabProps {
  assets: AdminAsset[];
  storageConfigured: boolean;
  onReload: () => Promise<void>;
}

export function AdminAssetsTab({ assets, onReload }: AdminAssetsTabProps) {
  const { refreshAssets } = useAssets();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [selectedAsset, setSelectedAsset] = useState<AdminAsset | null>(null);
  const [draftUrl, setDraftUrl] = useState('');
  const [modalError, setModalError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AdminAsset | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const openPreview = (asset: AdminAsset) => {
    setSelectedAsset(asset);
    setDraftUrl(asset.url);
    setModalError('');
  };

  const handleSync = async (force: boolean) => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await adminApi.syncAssets(force);
      await onReload();
      await refreshAssets();
      const failText =
        res.failed.length > 0
          ? ` Ошибки (${res.failed.length}): ${res.failed.map((f) => `${f.assetKey}: ${f.error}`).join('; ')}`
          : '';
      setNotice(`Загружено: ${res.uploaded}, пропущено (уже в облаке): ${res.skipped}.${failText}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось синхронизировать файлы.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateParallax = async () => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await adminApi.generateParallaxAssets();
      await onReload();
      await refreshAssets();
      const failText =
        res.failed.length > 0
          ? ` Ошибки (${res.failed.length}): ${res.failed.map((f) => `${f.assetKey}: ${f.error}`).join('; ')}`
          : '';
      setNotice(`Сгенерированы прозрачные PNG-слои: ${res.generated.length} шт.${failText}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сгенерировать слои лендинга.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveUrl = async () => {
    if (!selectedAsset) return;
    const nextUrl = draftUrl.trim();
    if (!nextUrl) {
      setModalError('Укажите прямую ссылку на изображение.');
      return;
    }
    setBusy(true);
    setModalError('');
    setNotice('');
    try {
      const res = await adminApi.updateAssetUrl(selectedAsset.assetKey, nextUrl);
      setSelectedAsset(res.asset);
      await onReload();
      await refreshAssets();
      setNotice(`Ссылка для «${selectedAsset.assetKey}» обновлена в базе данных.`);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Не удалось сохранить ссылку.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setDeleteError('');
    setNotice('');
    try {
      await adminApi.deleteAsset(deleteTarget.assetKey);
      const removedKey = deleteTarget.assetKey;
      setDeleteTarget(null);
      if (selectedAsset?.assetKey === removedKey) {
        setSelectedAsset(null);
      }
      await onReload();
      await refreshAssets();
      setNotice(`Изображение «${removedKey}» удалено из базы данных.`);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Не удалось удалить изображение.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      <GlassCard variant="gold" className="flex flex-col gap-4">
        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-[20px] font-bold text-gold-gradient">
                Галерея изображений и ProTalk Storage
              </h2>
              <p className="mt-1 text-[14px] text-white leading-relaxed">
                Все изображения приложения хранятся в облачном хранилище и загружаются по прямым HTTPS-ссылкам из базы данных ({assets.length} шт.). Нажмите на плитку для полного просмотра.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 shrink-0">
              <GoldButton variant="solid" onClick={() => void handleGenerateParallax()} disabled={busy}>
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>2.5D-слои (PNG)</span>
              </GoldButton>
              <GoldButton variant="gold-outline" onClick={() => void handleSync(false)} disabled={busy}>
                <CloudUpload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Синхронизировать</span>
              </GoldButton>
              <GoldButton variant="white-outline" onClick={() => void handleSync(true)} disabled={busy}>
                <span>Перезагрузить все</span>
              </GoldButton>
            </div>
          </div>

          {error && (
            <div className="gold-border-frame rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
              <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">{error}</span>
            </div>
          )}
          {notice && (
            <div className="liquid-glass-white rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
              <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">{notice}</span>
            </div>
          )}
        </div>
      </GlassCard>

      {assets.length === 0 ? (
        <GlassCard variant="white" className="p-8 text-center">
          <p className="relative z-10 text-[15px] text-white">В базе данных пока нет изображений.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {assets.map((asset) => {
            const isPng = asset.filename.toLowerCase().endsWith('.png') || /\.png(\?|$)/i.test(asset.url);
            const isCloud = /^https:\/\//.test(asset.url);

            return (
              <GlassCard
                key={asset.assetKey}
                variant={isCloud ? 'gold' : 'white'}
                ornamentSize="sm"
                className="p-3 flex flex-col gap-2.5 bg-transparent h-full"
              >
                <div className="relative z-10 flex flex-col gap-2.5 flex-1">
                  <button
                    type="button"
                    onClick={() => openPreview(asset)}
                    aria-label={`Открыть ${asset.assetKey}`}
                    className="w-full aspect-square rounded-none border border-amber-200/60 hover:border-amber-200 bg-transparent flex items-center justify-center overflow-hidden p-1.5 cursor-pointer transition-colors"
                  >
                    <img
                      src={asset.url}
                      alt={asset.assetKey}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className={`w-full h-full bg-transparent ${isPng ? 'object-contain' : 'object-cover'}`}
                    />
                  </button>

                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => openPreview(asset)}
                      className="text-left font-display text-[14px] font-semibold text-gold-gradient break-all leading-snug cursor-pointer"
                    >
                      {asset.assetKey}
                    </button>
                    <p className="text-[14px] text-white/85 break-all leading-snug truncate" title={asset.filename}>
                      {asset.filename}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/20">
                    <button
                      type="button"
                      onClick={() => openPreview(asset)}
                      className="flex-1 min-h-[38px] px-2.5 rounded-none btn-glass-gold-outline text-[14px] text-white cursor-pointer"
                    >
                      Открыть
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('');
                        setDeleteTarget(asset);
                      }}
                      disabled={busy}
                      aria-label={`Удалить ${asset.assetKey}`}
                      title="Удалить изображение"
                      className="min-h-[38px] min-w-[38px] rounded-none border border-white/55 hover:border-amber-200 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4 text-white" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Full Image Preview & Edit URL Modal */}
      <GlassModal
        open={Boolean(selectedAsset)}
        onClose={() => setSelectedAsset(null)}
        title={selectedAsset?.assetKey || 'Просмотр изображения'}
        subtitle={selectedAsset?.filename}
        maxWidthClass="max-w-3xl"
      >
        {selectedAsset && (
          <div className="flex flex-col gap-5">
            <div className="w-full border border-amber-200/60 p-3 flex items-center justify-center min-h-[240px]">
              <img
                src={selectedAsset.url}
                alt={selectedAsset.assetKey}
                referrerPolicy="no-referrer"
                className="max-h-[55vh] w-auto object-contain"
              />
            </div>

            {modalError && (
              <div className="border border-amber-200/80 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
                <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">{modalError}</span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label className="text-[14px] font-semibold text-gold-gradient">
                Прямая ссылка (HTTPS)
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={draftUrl}
                  onChange={(e) => setDraftUrl(e.target.value)}
                  className="flex-1 min-h-[44px] px-3.5 rounded-none input-glass text-[14px] text-white"
                />
                <GoldButton
                  variant="solid"
                  onClick={() => void handleSaveUrl()}
                  disabled={busy}
                >
                  <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Сохранить</span>
                </GoldButton>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-white/25">
              <a
                href={selectedAsset.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-4 rounded-none btn-glass-gold-outline inline-flex items-center justify-center gap-2 text-[14px] text-white"
              >
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Открыть оригинал</span>
              </a>

              <GoldButton
                variant="white-outline"
                disabled={busy}
                onClick={() => {
                  setDeleteError('');
                  setDeleteTarget(selectedAsset);
                }}
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Удалить из БД</span>
              </GoldButton>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Delete Image Confirmation Modal */}
      <DbConfirmModal
        open={Boolean(deleteTarget)}
        title="Подтвердите удаление изображения"
        subtitle={deleteTarget ? `Ключ: ${deleteTarget.assetKey}` : undefined}
        description="Запись об изображении будет синхронно удалена из таблицы siims_assets в базе данных. Продолжить?"
        confirmLabel="Да, удалить"
        cancelLabel="Отмена"
        busy={busy}
        error={deleteError}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
