import { useRef, useState } from 'react';
import { AlertCircle, Clock, Upload } from 'lucide-react';
import type { CreateWardrobePayload, WardrobeCategory } from '../../types/wardrobe';
import { CATEGORY_OPTIONS, PORTRAIT_PRESETS, SEASON_OPTIONS } from '../../utils/constants';
import { readFileAsDataUrl } from '../../utils/helpers';
import { useAuth } from '../../context/AuthContext';
import { useResetCountdown } from '../../hooks/useResetCountdown';
import { GlassModal } from '../ui/GlassModal';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

interface UploadItemModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: CreateWardrobePayload) => Promise<void>;
}

export function UploadItemModal({ open, onClose, onCreate }: UploadItemModalProps) {
  const { user, dailyUsage } = useAuth();
  const resetCountdown = useResetCountdown(dailyUsage?.nextResetAt);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WardrobeCategory>('dresses');
  const [season, setSeason] = useState('Всесезонный');
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [autoRecognize, setAutoRecognize] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const freeLeft = dailyUsage?.freeRecognitionsLeft ?? 10;
  const freeLimit = dailyUsage?.freeRecognitionsLimit ?? 10;
  const balance = user?.balanceIirki ?? 0;
  const uploadBlocked = freeLeft <= 0 && balance < 1;

  const reset = () => {
    setTitle('');
    setCategory('dresses');
    setSeason('Всесезонный');
    setColor('');
    setBrand('');
    setImageUrl('');
    setAutoRecognize(true);
    setError('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setImageUrl(dataUrl);
      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        setTitle(cleanName.slice(0, 60));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить файл.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (uploadBlocked) {
      setError(
        `Дневной лимит загрузок и баланс ИИрок исчерпаны. Обновление через ${resetCountdown} (в 01:00 МСК).`
      );
      return;
    }
    if (!imageUrl) {
      setError('Сначала выберите фотографию вещи, обуви, аксессуара, макияжа, прически или своего портрета.');
      return;
    }
    if (!title.trim()) {
      setError('Укажите название для фотографии.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        title: title.trim(),
        category,
        season,
        color: color.trim(),
        brand: brand.trim(),
        imageUrl,
        autoRecognize,
      });
      reset();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить элемент.');
    } finally {
      setSubmitting(false);
    }
  };

  const isPortrait = category === 'portrait';

  return (
    <GlassModal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={isPortrait ? 'Загрузить свое фото (портрет)' : 'Добавить фото в гардероб'}
      subtitle={`Бесплатно сегодня: ${freeLeft} из ${freeLimit} (вещи и портреты общие) · далее 1 ИИрка`}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="border border-amber-200/60 rounded-none p-3 flex flex-wrap items-center justify-between gap-2 text-[14px] text-white tabular-nums">
          <span className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
            <span>Сброс бесплатных загрузок (01:00 МСК):</span>
          </span>
          <strong className="text-amber-200">{resetCountdown}</strong>
        </div>

        {uploadBlocked && (
          <div className="gold-border-frame rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Лимит бесплатных загрузок и платный баланс ИИрок закончились. Новые загрузки откроются через {resetCountdown} (в 01:00 МСК).
            </span>
          </div>
        )}

        {error && (
          <div className="gold-border-frame rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">{error}</span>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadBlocked}
          className={`w-full min-h-[140px] rounded-none btn-glass-gold-outline p-4 flex flex-col items-center justify-center gap-3 ${
            uploadBlocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Предпросмотр загружаемого фото"
              referrerPolicy="no-referrer"
              className="max-h-48 rounded-none object-contain border border-white"
            />
          ) : (
            <>
              <Upload className="w-7 h-7 text-amber-200" aria-hidden="true" />
              <span className="text-[15px] font-semibold text-white text-center">
                Нажмите, чтобы выбрать фото (PNG, JPEG, WebP)
              </span>
              <span className="text-[14px] text-white/90">До 2,8 МБ</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] font-medium text-white">Категория</span>
            <GlassDropdown
              label="Выберите категорию"
              value={category}
              options={CATEGORY_OPTIONS}
              onChange={(val) => {
                const next = val as WardrobeCategory;
                setCategory(next);
                if (next === 'portrait' && !title.trim()) {
                  setTitle(PORTRAIT_PRESETS[0]);
                }
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] font-medium text-white">Сезон</span>
            <GlassDropdown
              label="Выберите сезон"
              value={season}
              options={SEASON_OPTIONS.map((s) => ({ value: s, label: s }))}
              onChange={setSeason}
            />
          </div>
        </div>

        {isPortrait && (
          <div className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-amber-200">
              Пресет для портретного фото:
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PORTRAIT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTitle(preset)}
                  className={`min-h-[38px] px-2.5 py-1 rounded-none text-[14px] cursor-pointer text-center ${
                    title === preset ? 'btn-gold-solid font-semibold' : 'btn-glass-outline text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          {isPortrait ? 'Подпись фото (можно выбрать пресет выше)' : 'Название вещи или образа'}
          <input
            type="text"
            required
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isPortrait ? 'Например, В полный рост' : 'Например, Шелковая блуза или Вечерний пучок'}
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>

        {!isPortrait && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
              Цвет (необязательно)
              <input
                type="text"
                maxLength={40}
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Определит нейросеть"
                className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
              Бренд (необязательно)
              <input
                type="text"
                maxLength={60}
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Если нужно указать"
                className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
              />
            </label>
          </div>
        )}

        <label className="flex items-start gap-3 min-h-[44px] text-[14px] text-white cursor-pointer">
          <input
            type="checkbox"
            checked={autoRecognize}
            onChange={(e) => setAutoRecognize(e.target.checked)}
            className="w-5 h-5 mt-0.5 accent-amber-300 rounded-none shrink-0"
          />
          <span>
            {isPortrait
              ? 'Сделать ИИ-описание портрета после загрузки'
              : 'Запустить распознавание нейросетью после загрузки'}
          </span>
        </label>

        <GoldButton type="submit" variant="solid" fullWidth disabled={submitting || uploadBlocked}>
          {uploadBlocked
            ? `Загрузка недоступна · сброс ${resetCountdown}`
            : submitting
              ? 'Сохраняем...'
              : freeLeft > 0
                ? 'Сохранить (бесплатная загрузка)'
                : 'Сохранить (1 ИИрка)'}
        </GoldButton>
      </form>
    </GlassModal>
  );
}
