import { BANANA_ASPECT_RATIOS, type BananaCollageBlocks } from '../../types/studio';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

export interface BananaUiSettings {
  model: '829' | 'classic';
  aspectRatio: string;
  outputFormat: 'png' | 'jpg';
  accentStyle: 'minimal' | 'gold_callouts' | 'magazine';
  collageBlocks: BananaCollageBlocks;
}

interface BananaSettingsPanelProps {
  value: BananaUiSettings;
  onChange: (next: BananaUiSettings) => void;
}

const PRESET_RATIOS = ['9:16', '4:5', '1:1', '16:9'];

const BLOCK_LABELS: Array<{ key: keyof BananaCollageBlocks; label: string }> = [
  { key: 'fullLook', label: 'Человек в полный рост (реалистичное фото)' },
  { key: 'hairstyleProfile', label: 'Крупный профиль прически и головы' },
  { key: 'makeupBlock', label: 'Блок крупного плана макияжа' },
  { key: 'itemCallouts', label: 'Выноски вещей кириллицей (на русском)' },
  { key: 'beautyInfographic', label: 'Бьюти-инфографика с оттенками' },
  { key: 'posterTitle', label: 'Заголовок образа и повода' },
];

const ACCENT_OPTIONS: Array<{ value: BananaUiSettings['accentStyle']; label: string }> = [
  { value: 'gold_callouts', label: 'Деликатный золотой акцент Siims' },
  { value: 'minimal', label: 'Минимум графики (только фото)' },
  { value: 'magazine', label: 'Журнальная верстка и кириллица' },
];

export function BananaSettingsPanel({ value, onChange }: BananaSettingsPanelProps) {
  const isBanana = value.model === '829';

  const setPatch = (patch: Partial<BananaUiSettings>) => {
    onChange({ ...value, ...patch });
  };

  const toggleBlock = (key: keyof BananaCollageBlocks) => {
    onChange({
      ...value,
      collageBlocks: { ...value.collageBlocks, [key]: !value.collageBlocks[key] },
    });
  };

  return (
    <div className="border border-amber-200/50 rounded-none p-3.5 md:p-4 flex flex-col gap-4 bg-transparent">
      <div className="flex flex-col gap-2">
        <span className="text-[14px] font-semibold text-amber-200">
          Модель генерации образа
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <GoldButton
            variant={isBanana ? 'solid' : 'white-outline'}
            onClick={() => setPatch({ model: '829' })}
            className="w-full"
          >
            <span>Основная (фото-коллаж)</span>
          </GoldButton>
          <GoldButton
            variant={!isBanana ? 'solid' : 'white-outline'}
            onClick={() => setPatch({ model: 'classic' })}
            className="w-full"
          >
            <span>Классическая примерка</span>
          </GoldButton>
        </div>
      </div>

      {isBanana ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/25 pt-3 text-[14px]">
            <span className="text-white">Разрешение (фиксированное для цены):</span>
            <span className="font-semibold text-amber-200 border border-amber-200/70 px-2.5 py-0.5 tabular-nums">
              1K
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-white">Формат и фон</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <GoldButton
                variant={value.outputFormat === 'jpg' ? 'solid' : 'white-outline'}
                onClick={() => setPatch({ outputFormat: 'jpg' })}
              >
                <span>JPG (реалистичный фон)</span>
              </GoldButton>
              <GoldButton
                variant={value.outputFormat === 'png' ? 'solid' : 'white-outline'}
                onClick={() => setPatch({ outputFormat: 'png' })}
              >
                <span>PNG (прозрачный фон)</span>
              </GoldButton>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-white">Пропорции кадра</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_RATIOS.map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setPatch({ aspectRatio: ratio })}
                  className={`min-h-[42px] px-3 rounded-none text-[14px] font-semibold tabular-nums cursor-pointer ${
                    value.aspectRatio === ratio ? 'btn-gold-solid' : 'btn-glass-outline text-white'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
            <GlassDropdown
              label="Все пропорции"
              value={value.aspectRatio}
              options={BANANA_ASPECT_RATIOS.map((r) => ({
                value: r,
                label: r === 'auto' ? 'Авто (по референсу)' : r,
              }))}
              onChange={(ratio) => setPatch({ aspectRatio: ratio })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] font-medium text-white">Стиль оформления (акцент поверх реалистичного фото)</span>
            <GlassDropdown
              label="Выберите стиль акцента"
              value={value.accentStyle}
              options={ACCENT_OPTIONS}
              onChange={(val) => setPatch({ accentStyle: val as BananaUiSettings['accentStyle'] })}
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-white/25 pt-3">
            <span className="text-[14px] font-semibold text-amber-200">
              Блоки единого коллажа (одна картинка)
            </span>
            <div className="grid grid-cols-1 gap-2">
              {BLOCK_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-3 min-h-[36px] text-[14px] text-white cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={value.collageBlocks[item.key]}
                    onChange={() => toggleBlock(item.key)}
                    className="w-5 h-5 mt-0.5 accent-amber-300 rounded-none shrink-0"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <p className="text-[14px] text-white/90 leading-relaxed border-t border-white/25 pt-2.5">
            1 генерация в день бесплатно (обновление в 01:00 МСК), далее 10 ИИрок за любую картинку. При ошибке или блокировке фильтром ИИрки и бесплатная попытка автоматически возвращаются.
          </p>
        </>
      ) : (
        <p className="text-[14px] text-white/90 leading-relaxed border-t border-white/25 pt-2.5">
          Классическая генерация: 1 бесплатно в день (сброс в 01:00 МСК), далее 10 ИИрок. Для коллажей с кириллицей и прозрачным фоном рекомендуем основную модель.
        </p>
      )}
    </div>
  );
}
