import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, CheckSquare, Loader2, Sparkles, Square, Upload } from 'lucide-react';
import type { BeautyIntakeAnswers } from '../../types/beauty';
import type { WardrobeItem } from '../../types/wardrobe';
import { readFileAsDataUrl, cn } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

interface BeautyIntakeFormProps {
  portraits: WardrobeItem[];
  defaultSelfieUrl: string;
  balanceIirki: number;
  submitting: boolean;
  onSubmit: (payload: {
    title: string;
    selfieUrl: string;
    withPoster: boolean;
    aspectRatio: string;
    intakeAnswers: BeautyIntakeAnswers;
  }) => Promise<void>;
  onError: (msg: string) => void;
}

const ASPECT_OPTIONS = [
  { value: '3:4', label: '3:4 · Вертикальный постер' },
  { value: '4:5', label: '4:5 · Портретная карточка' },
  { value: '9:16', label: '9:16 · Сторис / телефон' },
  { value: '1:1', label: '1:1 · Квадрат' },
  { value: '16:9', label: '16:9 · Горизонтальный лист' },
];

const PHOTO_CHECKS: Array<{
  key: keyof BeautyIntakeAnswers['photoChecklist'];
  label: string;
  hint: string;
}> = [
  {
    key: 'frontFace',
    label: 'Лицо строго анфас',
    hint: 'Голова ровно, взгляд прямо в камеру, волосы не перекрывают овал.',
  },
  {
    key: 'daylight',
    label: 'Дневной свет от окна',
    hint: 'Мягкое освещение без жёстких теней и цветных ламп.',
  },
  {
    key: 'noFilters',
    label: 'Без макияжа и фильтров',
    hint: 'Естественный тон кожи и ресниц, отключена ретушь камеры.',
  },
  {
    key: 'neutralWhiteBalance',
    label: 'Нейтральный баланс белого',
    hint: 'Фон и свет без выраженного жёлтого, синего или оранжевого сдвига.',
  },
];

const HAIR_DENSITY_OPTIONS = [
  { value: 'Не знаю / оценить по фото', label: 'Не знаю / оценить по фото' },
  { value: 'Тонкие, негустые', label: 'Тонкие, негустые' },
  { value: 'Средняя густота', label: 'Средняя густота' },
  { value: 'Густые и плотные', label: 'Густые и плотные' },
];

const HAIR_TEXTURE_OPTIONS = [
  { value: 'Не знаю / оценить по фото', label: 'Не знаю / оценить по фото' },
  { value: 'Прямые гладкие', label: 'Прямые гладкие' },
  { value: 'Слегка волнистые / пушатся', label: 'Слегка волнистые / пушатся' },
  { value: 'Кудрявые / упругая волна', label: 'Кудрявые / упругая волна' },
];

const SKIN_CHOICE_OPTIONS = [
  { value: 'Не отмечала', label: 'Не отмечала' },
  { value: 'Нет', label: 'Нет' },
  { value: 'Иногда', label: 'Иногда' },
  { value: 'Да, заметно', label: 'Да, заметно' },
];

export function BeautyIntakeForm({
  portraits,
  defaultSelfieUrl,
  balanceIirki,
  submitting,
  onSubmit,
  onError,
}: BeautyIntakeFormProps) {
  const [title, setTitle] = useState('Паспорт визуального стиля');
  const [selfieUrl, setSelfieUrl] = useState(defaultSelfieUrl);
  const [withPoster, setWithPoster] = useState(true);
  const [aspectRatio, setAspectRatio] = useState('3:4');

  const [photoChecklist, setPhotoChecklist] = useState<BeautyIntakeAnswers['photoChecklist']>({
    frontFace: true,
    daylight: true,
    noFilters: true,
    neutralWhiteBalance: true,
  });

  const [hair, setHair] = useState<BeautyIntakeAnswers['hair']>({
    density: 'Средняя густота',
    texture: 'Прямые гладкие',
    naturalStyling: 'Сушу феном за 5–10 минут без сложных укладок',
  });

  const [skin, setSkin] = useState<BeautyIntakeAnswers['skin']>({
    tightness: 'Иногда',
    oilShine: 'Иногда',
    sensitivity: 'Нет',
    acneOrPigmentation: 'Нет',
    allergiesOrTreatment: 'Нет',
  });

  const totalCost = 10;
  const insufficientBalance = balanceIirki < totalCost;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setSelfieUrl(dataUrl);
      onError('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Не удалось загрузить селфи.');
    }
  };

  const toggleCheck = (key: keyof BeautyIntakeAnswers['photoChecklist']) => {
    setPhotoChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selfieUrl) {
      onError('Загрузите селфи или выберите портрет из гардероба.');
      return;
    }
    if (insufficientBalance) {
      onError(`Недостаточно ИИрок на балансе. Для создания паспорта нужно ${totalCost} ИИрок.`);
      return;
    }
    await onSubmit({
      title: title.trim() || 'Паспорт визуального стиля',
      selfieUrl,
      withPoster,
      aspectRatio,
      intakeAnswers: {
        photoChecklist,
        hair,
        skin,
      },
    });
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start">
      <div className="lg:col-span-5 flex flex-col gap-5">
        <GlassCard variant="gold" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient leading-tight">
              Шаг 1 · Селфи для анализа
            </h2>
          </div>

          <div className="relative w-full aspect-[3/4] border border-amber-200/70 overflow-hidden bg-transparent flex items-center justify-center">
            {selfieUrl ? (
              <img
                src={selfieUrl}
                alt="Выбранное селфи для бьюти-разбора"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <p className="text-[14px] text-white px-4 text-center">
                Загрузите портрет анфас при дневном свете
              </p>
            )}
          </div>

          <label className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 btn-glass-gold-outline text-[15px] font-semibold text-white cursor-pointer text-center">
            <Upload className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
            <span>Загрузить новое селфи</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>

          {portraits.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-[14px] text-amber-200 font-semibold">
                Или выберите портрет из гардероба:
              </p>
              <div className="grid grid-cols-3 gap-2">
                {portraits.slice(0, 6).map((portrait) => {
                  const selected = selfieUrl === portrait.imageUrl;
                  return (
                    <button
                      key={portrait.id}
                      type="button"
                      onClick={() => setSelfieUrl(portrait.imageUrl)}
                      aria-pressed={selected}
                      className={cn(
                        'relative aspect-[3/4] overflow-hidden border cursor-pointer transition-colors bg-transparent p-0',
                        selected ? 'border-amber-200 ring-2 ring-amber-200/70' : 'border-white/45 hover:border-amber-200/80'
                      )}
                    >
                      <img
                        src={portrait.imageUrl}
                        alt={portrait.title}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-2 border-t border-white/25">
            <p className="text-[14px] font-semibold text-gold-gradient">
              Чек-лист качества фото
            </p>
            <p className="text-[14px] text-white leading-relaxed">
              Если снимок не соответствует условиям, система бережно остановится и подскажет, как переснять кадр без домыслов.
            </p>
            <div className="flex flex-col gap-2">
              {PHOTO_CHECKS.map((item) => {
                const checked = photoChecklist[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleCheck(item.key)}
                    aria-pressed={checked}
                    className={cn(
                      'w-full text-left flex items-start gap-3 p-3 border backdrop-blur-md cursor-pointer transition-colors bg-transparent min-w-0',
                      checked ? 'border-amber-200' : 'border-white/40 hover:border-amber-200/70'
                    )}
                  >
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Square className="w-5 h-5 text-white shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[14px] font-semibold text-white break-words">{item.label}</span>
                      <span className="text-[14px] text-white/85 leading-snug break-words">{item.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="lg:col-span-7 flex flex-col gap-5">
        <GlassCard variant="white" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
          <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient leading-tight">
            Шаг 2 · Короткая анкета (для точности рекомендаций)
          </h2>

          <label className="flex flex-col gap-1.5">
            <span className="text-[14px] font-semibold text-amber-200">Название паспорта</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Например: Весенний бьюти-паспорт"
              className="w-full min-h-[48px] px-4 py-2.5 input-glass text-[15px] text-white placeholder:text-white/60"
            />
          </label>

          <div className="pt-2 border-t border-white/25 flex flex-col gap-3">
            <h3 className="text-[16px] font-bold text-gold-gradient">Волосы и привычки укладки</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] text-white font-semibold">Густота</span>
                <GlassDropdown
                  label="Густота волос"
                  value={hair.density}
                  options={HAIR_DENSITY_OPTIONS}
                  onChange={(value) => setHair((prev) => ({ ...prev, density: value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] text-white font-semibold">Текстура</span>
                <GlassDropdown
                  label="Текстура волос"
                  value={hair.texture}
                  options={HAIR_TEXTURE_OPTIONS}
                  onChange={(value) => setHair((prev) => ({ ...prev, texture: value }))}
                />
              </div>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-[14px] text-white font-semibold">Сколько времени готовы уделять укладке?</span>
              <input
                type="text"
                value={hair.naturalStyling}
                onChange={(e) => setHair((prev) => ({ ...prev, naturalStyling: e.target.value }))}
                maxLength={180}
                className="w-full min-h-[48px] px-4 py-2.5 input-glass text-[15px] text-white"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-white/25 flex flex-col gap-3">
            <h3 className="text-[16px] font-bold text-gold-gradient">5 вопросов по базовому уходу</h3>
            <p className="text-[14px] text-white leading-relaxed">
              Мы не ставим диагноз по фотографии. Ответы помогают предложить бережную базовую схему: мягкое очищение, увлажнение и SPF 30+.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] text-white font-semibold">Есть стянутость после умывания?</span>
                <GlassDropdown
                  label="Стянутость кожи"
                  value={skin.tightness}
                  options={SKIN_CHOICE_OPTIONS}
                  onChange={(value) => setSkin((prev) => ({ ...prev, tightness: value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] text-white font-semibold">Заметен жирный блеск в течение дня?</span>
                <GlassDropdown
                  label="Жирный блеск"
                  value={skin.oilShine}
                  options={SKIN_CHOICE_OPTIONS}
                  onChange={(value) => setSkin((prev) => ({ ...prev, oilShine: value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] text-white font-semibold">Кожа чувствительная / легко краснеет?</span>
                <GlassDropdown
                  label="Чувствительность кожи"
                  value={skin.sensitivity}
                  options={SKIN_CHOICE_OPTIONS}
                  onChange={(value) => setSkin((prev) => ({ ...prev, sensitivity: value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] text-white font-semibold">Беспокоят высыпания или пигментация?</span>
                <GlassDropdown
                  label="Высыпания или пигментация"
                  value={skin.acneOrPigmentation}
                  options={SKIN_CHOICE_OPTIONS}
                  onChange={(value) => setSkin((prev) => ({ ...prev, acneOrPigmentation: value }))}
                />
              </div>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-[14px] text-white font-semibold">Есть аллергии или назначенное лечение у дерматолога?</span>
              <input
                type="text"
                value={skin.allergiesOrTreatment}
                onChange={(e) => setSkin((prev) => ({ ...prev, allergiesOrTreatment: e.target.value }))}
                maxLength={180}
                placeholder="Нет / Укажите кратко"
                className="w-full min-h-[48px] px-4 py-2.5 input-glass text-[15px] text-white placeholder:text-white/60"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-white/25 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setWithPoster((prev) => !prev)}
              aria-pressed={withPoster}
              className={cn(
                'w-full text-left flex items-start gap-3 p-3.5 border backdrop-blur-md cursor-pointer bg-transparent transition-colors',
                withPoster ? 'border-amber-200' : 'border-white/45 hover:border-amber-200/80'
              )}
            >
              {withPoster ? (
                <CheckSquare className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Square className="w-5 h-5 text-white shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[15px] font-semibold text-gold-gradient break-words">
                  Сгенерировать постер-паспорт с инфографикой
                </span>
                <span className="text-[14px] text-white leading-snug break-words">
                  Визуальный лист с вашими оттенками волос, палитрами макияжа и подписями входит в стоимость паспорта.
                </span>
              </span>
            </button>

            {withPoster && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] font-semibold text-white">Формат постера</span>
                <GlassDropdown
                  label="Формат постера"
                  value={aspectRatio}
                  options={ASPECT_OPTIONS}
                  onChange={setAspectRatio}
                />
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[14px] text-white">
              Стоимость: <span className="font-bold text-amber-200">10 ИИрок</span> · Ваш баланс:{' '}
              <span className="font-bold text-white tabular-nums">{balanceIirki}</span>
            </p>
            <GoldButton
              type="submit"
              variant="solid"
              disabled={submitting || !selfieUrl || insufficientBalance}
              className="w-full sm:w-auto whitespace-normal text-center"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                  <span>Создаём паспорт...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Создать паспорт стиля · 10 ИИрок</span>
                </>
              )}
            </GoldButton>
          </div>
        </GlassCard>
      </div>
    </form>
  );
}
