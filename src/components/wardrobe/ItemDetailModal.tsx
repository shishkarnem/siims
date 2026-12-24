import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, Trash2 } from 'lucide-react';
import type { WardrobeCategory, WardrobeItem } from '../../types/wardrobe';
import { CATEGORY_OPTIONS, SEASON_OPTIONS, getCategoryLabel } from '../../utils/constants';
import { formatRussianDate } from '../../utils/helpers';
import { GlassModal } from '../ui/GlassModal';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

interface ItemDetailModalProps {
  item: WardrobeItem | null;
  onClose: () => void;
  onUpdate: (
    id: string,
    payload: Partial<Pick<WardrobeItem, 'title' | 'category' | 'color' | 'season' | 'brand' | 'aiDescription'>>
  ) => Promise<WardrobeItem>;
  onRecognize: (id: string) => Promise<WardrobeItem>;
  onDelete: (id: string) => Promise<void>;
}

export function ItemDetailModal({
  item,
  onClose,
  onUpdate,
  onRecognize,
  onDelete,
}: ItemDetailModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WardrobeCategory>('dresses');
  const [color, setColor] = useState('');
  const [season, setSeason] = useState('Всесезонный');
  const [brand, setBrand] = useState('');
  const [aiDescription, setAiDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!item) return;
    setTitle(item.title);
    setCategory(item.category);
    setColor(item.color);
    setSeason(item.season);
    setBrand(item.brand);
    setAiDescription(item.aiDescription);
    setNotice('');
    setError('');
  }, [item]);

  if (!item) return null;

  const handleSave = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await onUpdate(item.id, { title, category, color, season, brand, aiDescription });
      setNotice('Изменения сохранены.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecognize = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const updated = await onRecognize(item.id);
      setColor(updated.color);
      setSeason(updated.season);
      setBrand(updated.brand);
      setAiDescription(updated.aiDescription);
      setNotice('Описание обновлено нейросетью.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка распознавания.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(item.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить элемент.');
      setBusy(false);
    }
  };

  return (
    <GlassModal
      open={Boolean(item)}
      onClose={onClose}
      title={item.title}
      subtitle={`${getCategoryLabel(item.category)} · Добавлено ${formatRussianDate(item.createdAt)}`}
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-col gap-4">
        <div className="aspect-[16/10] w-full rounded-none overflow-hidden border border-white">
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {error && (
          <div className="gold-border-frame rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="liquid-glass-white rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
            <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Название
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] font-medium text-white">Категория</span>
            <GlassDropdown
              label="Категория"
              value={category}
              options={CATEGORY_OPTIONS}
              onChange={(v) => setCategory(v as WardrobeCategory)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] font-medium text-white">Сезон</span>
            <GlassDropdown
              label="Сезон"
              value={season}
              options={SEASON_OPTIONS.map((s) => ({ value: s, label: s }))}
              onChange={setSeason}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
            Цвет
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
            Бренд
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Описание нейросети
          <textarea
            rows={3}
            value={aiDescription}
            onChange={(e) => setAiDescription(e.target.value)}
            className="w-full p-4 rounded-none input-glass text-[15px] leading-relaxed"
          />
        </label>

        {item.aiTags.length > 0 && (
          <p className="text-[14px] text-white">
            Теги: {item.aiTags.join(' · ')}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <GoldButton variant="solid" onClick={() => void handleSave()} disabled={busy} className="flex-1">
            Сохранить
          </GoldButton>
          <GoldButton variant="gold-outline" onClick={() => void handleRecognize()} disabled={busy} className="flex-1">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Распознать</span>
          </GoldButton>
          <GoldButton variant="white-outline" onClick={() => void handleDelete()} disabled={busy}>
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Удалить</span>
          </GoldButton>
        </div>
      </div>
    </GlassModal>
  );
}
