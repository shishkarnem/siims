import { useRef, useState } from 'react';
import { Upload, UserRound } from 'lucide-react';
import type { CreateWardrobePayload, WardrobeItem } from '../../types/wardrobe';
import { PORTRAIT_PRESETS } from '../../utils/constants';
import { useAssets } from '../../context/AssetsContext';
import { readFileAsDataUrl } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface AvatarSelectorProps {
  avatarUrl: string;
  portraits: WardrobeItem[];
  uploadsBlocked: boolean;
  resetCountdown: string;
  freeUploadsLeft: number;
  freeUploadsLimit: number;
  onChange: (url: string) => void;
  onSavePortrait?: (payload: CreateWardrobePayload) => Promise<WardrobeItem>;
  onError: (msg: string) => void;
}

export function AvatarSelector({
  avatarUrl,
  portraits,
  uploadsBlocked,
  resetCountdown,
  freeUploadsLeft,
  freeUploadsLimit,
  onChange,
  onSavePortrait,
  onError,
}: AvatarSelectorProps) {
  const { assets } = useAssets();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string>(PORTRAIT_PRESETS[0]);
  const [uploading, setUploading] = useState(false);

  const fallbackPresets = [
    { label: 'Дневной портрет', url: assets.casualLook },
    { label: 'Вечерний портрет', url: assets.eveningLook },
  ].filter((p) => Boolean(p.url));

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (uploadsBlocked) {
      onError(
        `Дневные бесплатные загрузки и ИИрки закончились. Обновление через ${resetCountdown} (в 01:00 МСК).`
      );
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (onSavePortrait) {
        const saved = await onSavePortrait({
          title: selectedPreset,
          category: 'portrait',
          imageUrl: dataUrl,
          season: 'Всесезонный',
          autoRecognize: false,
        });
        onChange(saved.imageUrl);
      } else {
        onChange(dataUrl);
      }
      onError('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось загрузить фото.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <GlassCard variant="gold" ornamentSize="lg" className="flat-on-mobile flex flex-col gap-4">
      <div className="relative z-10">
        <h2 className="font-display text-[19px] font-semibold text-gold-gradient">
          1. Фото для примерки (1 из 14 референсов)
        </h2>
        <p className="mt-1 text-[14px] text-white">
          Выберите сохраненный портрет или загрузите новый (считается в общие загрузки: {freeUploadsLeft}/{freeUploadsLimit} до 01:00 МСК)
        </p>
      </div>

      <div className="relative z-10 gold-border-frame rounded-none p-2 sm:p-2.5 mirror-sheen mirror-sheen-auto">
        <span className="mirror-sheen-layer" aria-hidden="true" />
        <RussianOrnamentCorners variant="gold" size="sm" />
        <div className="aspect-[3/4] w-full max-h-[380px] rounded-none overflow-hidden border border-amber-200/80 relative z-10 flex items-center justify-center bg-transparent">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Базовое фото для виртуальной примерки"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <UserRound className="w-12 h-12 text-amber-200" aria-hidden="true" />
          )}
        </div>
      </div>

      <div className="relative z-10 flex flex-col gap-2">
        <span className="text-[14px] font-medium text-amber-200">
          Подпись для загрузки нового фото:
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {PORTRAIT_PRESETS.slice(0, 4).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setSelectedPreset(preset)}
              className={`min-h-[38px] px-2.5 py-1 rounded-none text-[14px] cursor-pointer text-center ${
                selectedPreset === preset ? 'btn-gold-solid font-semibold' : 'btn-glass-outline text-white'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => void handleFile(e)}
        className="hidden"
      />

      <GoldButton
        variant="gold-outline"
        fullWidth
        disabled={uploading || uploadsBlocked}
        onClick={() => inputRef.current?.click()}
        className="relative z-10"
      >
        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {uploadsBlocked
            ? `Лимит исчерпан · сброс ${resetCountdown}`
            : uploading
              ? 'Сохраняем портрет...'
              : `Загрузить «${selectedPreset}»`}
        </span>
      </GoldButton>

      {portraits.length > 0 && (
        <div className="relative z-10 flex flex-col gap-2">
          <span className="text-[14px] font-medium text-amber-200">
            Ваши сохраненные портреты ({portraits.length}):
          </span>
          <div className="grid grid-cols-3 gap-2">
            {portraits.map((p) => {
              const active = avatarUrl === p.imageUrl;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange(p.imageUrl)}
                  className={`p-1 rounded-none flex flex-col gap-1 cursor-pointer min-w-0 ${
                    active ? 'border-2 border-amber-200' : 'border border-white/50'
                  }`}
                >
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-20 object-cover object-top"
                  />
                  <span className="text-[14px] text-white truncate w-full text-center">
                    {p.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {fallbackPresets.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 relative z-10">
          {fallbackPresets.map((preset) => {
            const active = avatarUrl === preset.url;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.url)}
                className={`relative min-h-[46px] px-3 py-2 rounded-none text-[14px] font-medium text-white cursor-pointer text-center break-words ${
                  active ? 'btn-glass-gold-outline' : 'btn-glass-outline'
                }`}
              >
                {active && <RussianOrnamentCorners variant="gold" size="xs" />}
                <span className="relative z-10">{preset.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
