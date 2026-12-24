import { Check, Shirt, Sparkles, Wand2, X } from 'lucide-react';
import type { WardrobeItem } from '../../types/wardrobe';
import { MAX_LOOK_WARDROBE_ITEMS, MAX_TOTAL_REFERENCES, getCategoryLabel } from '../../utils/constants';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';
import { BananaSettingsPanel, type BananaUiSettings } from './BananaSettingsPanel';

interface LookBuilderPanelProps {
  items: WardrobeItem[];
  selectedIds: string[];
  onToggleItem: (id: string) => void;
  title: string;
  onTitleChange: (val: string) => void;
  occasion: string;
  onOccasionChange: (val: string) => void;
  wish: string;
  onWishChange: (val: string) => void;
  collageComment: string;
  selectingCollage: boolean;
  onSelectCollage: () => void;
  makeupNote: string;
  onMakeupNoteChange: (val: string) => void;
  hairstyleNote: string;
  onHairstyleNoteChange: (val: string) => void;
  bananaSettings: BananaUiSettings;
  onBananaSettingsChange: (next: BananaUiSettings) => void;
  freeGenerationsLeft: number;
  resetCountdown: string;
  generating: boolean;
  onGenerate: () => void;
}

export function LookBuilderPanel({
  items,
  selectedIds,
  onToggleItem,
  title,
  onTitleChange,
  occasion,
  onOccasionChange,
  wish,
  onWishChange,
  collageComment,
  selectingCollage,
  onSelectCollage,
  makeupNote,
  onMakeupNoteChange,
  hairstyleNote,
  onHairstyleNoteChange,
  bananaSettings,
  onBananaSettingsChange,
  freeGenerationsLeft,
  resetCountdown,
  generating,
  onGenerate,
}: LookBuilderPanelProps) {
  const selectedItems = items.filter((item) => selectedIds.includes(item.id));
  const atLimit = selectedIds.length >= MAX_LOOK_WARDROBE_ITEMS;
  const totalRefs = selectedItems.length + 1;
  const generationCostLabel =
    freeGenerationsLeft > 0 ? 'Бесплатно (1/день)' : '10 ИИрок';

  return (
    <GlassCard variant="gold" className="flat-on-mobile flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[19px] font-semibold text-gold-gradient">
            Шаг 1. Подбор коллажа (до {MAX_LOOK_WARDROBE_ITEMS} предметов)
          </h2>
          <span className="border border-amber-200/70 px-2.5 py-0.5 text-[14px] font-semibold text-amber-200 tabular-nums">
            Референсы: {totalRefs} / {MAX_TOTAL_REFERENCES}
          </span>
        </div>
        <p className="text-[14px] text-white leading-relaxed">
          Укажите повод и пожелания — ИИ вернет подборку и объяснит выбор (1 ИИрка). Можно собирать и менять плитки вручную бесплатно.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Название образа
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Например, Вечер в голубом шелке"
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Повод
          <input
            type="text"
            value={occasion}
            onChange={(e) => onOccasionChange(e.target.value)}
            placeholder="Офис, прогулка, вечер"
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={wish}
          onChange={(e) => onWishChange(e.target.value)}
          placeholder="Пожелания стилисту (например, элегантно, без каблука)"
          className="flex-1 min-h-[46px] px-4 rounded-none input-glass text-[15px]"
        />
        <GoldButton
          variant="gold-outline"
          disabled={selectingCollage || items.length === 0}
          onClick={onSelectCollage}
          className="shrink-0"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{selectingCollage ? 'Подбираем...' : 'Подобрать с ИИ (1 ИИрка)'}</span>
        </GoldButton>
      </div>

      {collageComment && (
        <div className="border border-amber-200/80 rounded-none p-3.5 text-[14px] text-white leading-relaxed">
          <span className="text-amber-200 font-semibold">Почему выбраны эти предметы: </span>
          {collageComment}
        </div>
      )}

      {/* Selected tiles grid (up to 13 wardrobe items) */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
          <span className="font-medium text-amber-200 tabular-nums">
            Выбранные плитки ({selectedItems.length} из {MAX_LOOK_WARDROBE_ITEMS})
          </span>
          {atLimit && (
            <span className="text-white">
              Достигнут лимит (1 фото себя + 13 предметов = 14 референсов)
            </span>
          )}
        </div>
        {selectedItems.length === 0 ? (
          <div className="border border-white/35 p-3 text-[14px] text-white/90">
            Нажмите на вещи в списке ниже или воспользуйтесь ИИ-подбором (1 ИИрка).
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {selectedItems.map((item) => (
              <div
                key={item.id}
                className="relative border border-amber-200/80 rounded-none p-1.5 flex flex-col gap-1.5 bg-transparent"
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(item.id)}
                  aria-label={`Убрать ${item.title}`}
                  className="absolute top-1.5 right-1.5 w-7 h-7 bg-[#032345]/85 border border-amber-200 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover border border-white/60"
                  />
                ) : (
                  <div className="w-full h-24 flex items-center justify-center border border-white/60">
                    <Shirt className="w-6 h-6 text-amber-200" aria-hidden="true" />
                  </div>
                )}
                <p className="text-[14px] text-white truncate">{item.title}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Макияж
          <input
            type="text"
            value={makeupNote}
            onChange={(e) => onMakeupNoteChange(e.target.value)}
            placeholder="Сияющий тон, золотой акцент"
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Прическа
          <input
            type="text"
            value={hairstyleNote}
            onChange={(e) => onHairstyleNoteChange(e.target.value)}
            placeholder="Гладкий пучок или мягкие волны"
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>
      </div>

      <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
        {items.length === 0 ? (
          <p className="text-[15px] text-white py-4">
            Сначала добавьте вещи, макияж или прически в разделе «Гардероб».
          </p>
        ) : (
          items.map((item) => {
            const selected = selectedIds.includes(item.id);
            const blocked = !selected && atLimit;
            return (
              <button
                key={item.id}
                type="button"
                disabled={blocked}
                onClick={() => onToggleItem(item.id)}
                className={`w-full p-2.5 rounded-none flex items-center gap-3 text-left min-w-0 ${
                  selected
                    ? 'btn-glass-gold-outline cursor-pointer'
                    : blocked
                      ? 'border border-white/25 opacity-55 cursor-not-allowed'
                      : 'btn-glass-outline cursor-pointer'
                }`}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-none object-cover border border-white/80 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-none border border-white/80 shrink-0 flex items-center justify-center">
                    <Shirt className="w-5 h-5 text-amber-200" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-white truncate">{item.title}</p>
                  <p className="text-[14px] text-white/90 truncate">
                    {getCategoryLabel(item.category)}
                    {item.color ? ` · ${item.color}` : ''}
                  </p>
                </div>
                <div className="w-8 h-8 rounded-none border border-white flex items-center justify-center shrink-0">
                  {selected && <Check className="w-4 h-4 text-amber-200" aria-hidden="true" />}
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="flex flex-col gap-3 pt-2 border-t border-white/30">
        <h2 className="font-display text-[19px] font-semibold text-gold-gradient">
          Шаг 2. Настройки генерации ({bananaSettings.model === '829' ? 'Основная' : 'Классическая'})
        </h2>
        <BananaSettingsPanel value={bananaSettings} onChange={onBananaSettingsChange} />
      </div>

      <div className="text-[14px] text-white/90 flex flex-wrap items-center justify-between gap-2 tabular-nums">
        <span>
          Стоимость: <strong className="text-amber-200">1 бесплатная в день, далее 10 ИИрок</strong>
        </span>
        <span>Сброс бесплатных лимитов (01:00 МСК) через {resetCountdown}</span>
      </div>

      <GoldButton
        variant="solid"
        fullWidth
        disabled={generating || selectedIds.length === 0}
        onClick={onGenerate}
      >
        <Wand2 className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>
          {generating
            ? 'Создаем и сохраняем образ...'
            : `Сгенерировать образ · ${generationCostLabel}`}
        </span>
      </GoldButton>
    </GlassCard>
  );
}
