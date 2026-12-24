import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Images, RefreshCw } from 'lucide-react';
import { workspaceApi, type UserGalleryItem } from '../../../services/workspaceApi';
import { GlassCard } from '../../ui/GlassCard';
import { GlassDropdown } from '../../ui/GlassDropdown';
import { GlassModal } from '../../ui/GlassModal';
import { GoldButton } from '../../ui/GoldButton';

type GalleryFilter = 'all' | 'wardrobe' | 'portrait' | 'look' | 'beauty';

const FILTER_OPTIONS: Array<{ value: GalleryFilter; label: string }> = [
  { value: 'all', label: 'Все изображения' },
  { value: 'wardrobe', label: 'Гардероб' },
  { value: 'portrait', label: 'Портреты' },
  { value: 'look', label: 'Образы' },
  { value: 'beauty', label: 'Паспорт стиля' },
];

export function UserGallerySection() {
  const [items, setItems] = useState<UserGalleryItem[]>([]);
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeItem, setActiveItem] = useState<UserGalleryItem | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await workspaceApi.getUserGallery();
      setItems(res.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить вашу галерею.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'beauty') {
      return items.filter(
        (i) => i.sourceType === 'beauty_selfie' || i.sourceType === 'beauty_poster'
      );
    }
    return items.filter((i) => i.sourceType === filter);
  }, [items, filter]);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      <GlassCard variant="gold" ornamentSize="sm" className="p-4 sm:p-5">
        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <Images className="w-6 h-6 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="font-display text-[20px] font-bold text-gold-gradient leading-tight">
                  Моя галерея изображений
                </h2>
                <p className="mt-1 text-[14px] text-white">
                  Все ваши загруженные вещи, портреты, готовые образы и материалы паспорта стиля ({filteredItems.length} из {items.length})
                </p>
              </div>
            </div>
            <GoldButton
              variant="gold-outline"
              onClick={() => void loadGallery()}
              disabled={loading}
              className="shrink-0"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Обновить</span>
            </GoldButton>
          </div>

          <div className="hidden md:flex flex-wrap gap-2.5">
            {FILTER_OPTIONS.map((opt) => (
              <GoldButton
                key={opt.value}
                variant={filter === opt.value ? 'solid' : 'white-outline'}
                onClick={() => setFilter(opt.value)}
              >
                <span>{opt.label}</span>
              </GoldButton>
            ))}
          </div>

          <div className="md:hidden">
            <GlassDropdown
              label="Категория галереи"
              value={filter}
              options={FILTER_OPTIONS}
              onChange={(val) => setFilter(val as GalleryFilter)}
            />
          </div>

          {error && (
            <div className="border border-amber-200/80 rounded-none p-3 text-[14px] text-white break-words">
              {error}
            </div>
          )}
        </div>
      </GlassCard>

      {loading && items.length === 0 ? (
        <GlassCard variant="white" className="p-8 text-center">
          <p className="relative z-10 text-[15px] text-white">Загружаем ваши изображения...</p>
        </GlassCard>
      ) : filteredItems.length === 0 ? (
        <GlassCard variant="white" className="p-8 text-center">
          <p className="relative z-10 text-[15px] text-white">
            В этой категории пока нет изображений. Загрузите вещи в гардероб или создайте образ в примерочной.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {filteredItems.map((item) => (
            <GlassCard
              key={item.id}
              variant="gold"
              ornamentSize="sm"
              className="p-2.5 sm:p-3 flex flex-col gap-2.5 h-full"
            >
              <div className="relative z-10 flex flex-col gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => setActiveItem(item)}
                  aria-label={`Открыть ${item.title}`}
                  className="w-full aspect-[4/5] rounded-none border border-amber-200/55 hover:border-amber-200 overflow-hidden bg-transparent flex items-center justify-center cursor-pointer transition-colors"
                >
                  <img
                    src={item.url}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className={`w-full h-full ${item.isPng ? 'object-contain p-1' : 'object-cover'}`}
                  />
                </button>
                <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                  <p className="font-display text-[14px] font-semibold text-gold-gradient leading-snug break-words line-clamp-2">
                    {item.title}
                  </p>
                  <p className="text-[14px] text-white/85 leading-snug break-words">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={activeItem?.title || 'Просмотр изображения'}
        subtitle={
          activeItem ? `${activeItem.subtitle} · ${formatDate(activeItem.createdAt)}` : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {activeItem && (
          <div className="flex flex-col gap-4 items-center">
            <div className="w-full border border-amber-200/60 p-2 flex items-center justify-center">
              <img
                src={activeItem.url}
                alt={activeItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>
            <a
              href={activeItem.url}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] px-5 rounded-none btn-glass-gold-outline inline-flex items-center gap-2 text-[14px] text-white"
            >
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Открыть оригинал</span>
            </a>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
