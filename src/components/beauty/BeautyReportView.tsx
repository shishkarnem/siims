import { useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Droplets,
  ImagePlus,
  Loader2,
  Maximize2,
  Palette,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Wand2,
} from 'lucide-react';
import type { BeautyReportRecord } from '../../types/beauty';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GlassModal } from '../ui/GlassModal';
import { GoldButton } from '../ui/GoldButton';

interface BeautyReportViewProps {
  record: BeautyReportRecord;
  generatingPoster: boolean;
  deleting: boolean;
  onGeneratePoster: (aspectRatio: string) => Promise<void>;
  onDelete: () => Promise<void>;
  onApplyToTryOn: (patch: { makeupNote?: string; hairstyleNote?: string }) => void;
}

const POSTER_ASPECT_OPTIONS = [
  { value: '3:4', label: '3:4 · Вертикальный постер' },
  { value: '4:5', label: '4:5 · Портретная карточка' },
  { value: '9:16', label: '9:16 · Сторис' },
  { value: '1:1', label: '1:1 · Квадрат' },
  { value: '16:9', label: '16:9 · Горизонтальный лист' },
];

export function BeautyReportView({
  record,
  generatingPoster,
  deleting,
  onGeneratePoster,
  onDelete,
  onApplyToTryOn,
}: BeautyReportViewProps) {
  const [posterModalOpen, setPosterModalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(record.aspectRatio || '3:4');
  const [appliedHint, setAppliedHint] = useState('');

  const r = record.reportData;

  const triggerApply = (patch: { makeupNote?: string; hairstyleNote?: string }, label: string) => {
    setAppliedHint(label);
    onApplyToTryOn(patch);
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6 min-w-0">
      <GlassCard variant="gold" ornamentSize="lg" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 flex flex-col gap-1.5">
            <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-gold-gradient leading-tight break-words">
              {record.title}
            </h2>
            <p className="text-[14px] text-white/90 break-words">
              Создано {formatRussianDate(record.createdAt)} · Паспорт визуального стиля Siims
            </p>
          </div>
          <GoldButton
            variant="white-outline"
            onClick={() => setConfirmDeleteOpen(true)}
            disabled={deleting}
            className="w-full sm:w-auto"
          >
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Удалить паспорт</span>
          </GoldButton>
        </div>

        {appliedHint && (
          <div className="border border-amber-200 px-4 py-2.5 backdrop-blur-md flex items-center gap-2">
            <Check className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
            <p className="text-[14px] text-white break-words">
              Перенесено в примерочную: {appliedHint}
            </p>
          </div>
        )}

        <div className="border border-amber-200/80 p-4 backdrop-blur-md flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
            <h3 className="text-[16px] font-bold text-gold-gradient">
              Проверка качества фотографии
            </h3>
          </div>
          <p className="text-[15px] text-white leading-relaxed break-words">
            {r.photoCheck.verdict}
          </p>
          {r.photoCheck.retakeTips.length > 0 && (
            <ul className="mt-1 flex flex-col gap-1.5 list-disc list-inside text-[14px] text-white">
              {r.photoCheck.retakeTips.map((tip, idx) => (
                <li key={idx} className="leading-snug break-words">
                  {tip}
                </li>
              ))}
            </ul>
          )}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <GlassCard variant="gold" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold text-gold-gradient">
                Постер-паспорт с инфографикой
              </h3>
            </div>

            {record.posterImageUrl ? (
              <button
                type="button"
                onClick={() => setPosterModalOpen(true)}
                className="group relative w-full border border-amber-200/80 overflow-hidden bg-transparent p-0 cursor-pointer"
                aria-label="Открыть постер на весь экран"
              >
                <img
                  src={record.posterImageUrl}
                  alt={`Постер: ${record.title}`}
                  className="w-full h-auto object-cover"
                />
                <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-3 py-1.5 border border-amber-200 backdrop-blur-md text-[14px] font-semibold text-white">
                  <Maximize2 className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
                  <span>Увеличить</span>
                </span>
              </button>
            ) : (
              <div className="border border-white/40 p-5 text-center flex flex-col gap-2">
                <p className="text-[15px] text-white leading-relaxed">
                  Постер для этого паспорта ещё не создан. Соберите наглядную инфографику на базе вашего селфи и рекомендаций.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              <GlassDropdown
                label="Формат постера"
                value={aspectRatio}
                options={POSTER_ASPECT_OPTIONS}
                onChange={setAspectRatio}
              />
              <div className="flex flex-col sm:flex-row gap-2.5">
                <GoldButton
                  variant="solid"
                  onClick={() => void onGeneratePoster(aspectRatio)}
                  disabled={generatingPoster}
                  className="flex-1 whitespace-normal text-center"
                >
                  {generatingPoster ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>Генерируем...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {record.posterImageUrl
                          ? 'Обновить постер · 10 ИИрок'
                          : 'Создать постер · 10 ИИрок'}
                      </span>
                    </>
                  )}
                </GoldButton>
                {record.posterImageUrl && (
                  <a
                    href={record.posterImageUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 btn-glass-gold-outline text-[15px] font-semibold text-white shrink-0"
                  >
                    <Download className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
                    <span>Скачать</span>
                  </a>
                )}
              </div>
            </div>
          </GlassCard>

          <GlassCard variant="white" ornamentSize="sm" className="flat-on-mobile max-md:p-4 flex flex-col gap-3">
            <h3 className="font-display text-[17px] font-bold text-gold-gradient">
              Исходное селфи
            </h3>
            <div className="w-full aspect-[3/4] border border-white/45 overflow-hidden bg-transparent">
              <img
                src={record.selfieUrl}
                alt="Исходное селфи"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </GlassCard>
        </div>

        {r.photoCheck.suitable ? (
          <div className="lg:col-span-7 flex flex-col gap-5">
            <GlassCard variant="white" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-3.5">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient">
                  1. Исходные данные
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px] text-white">
                <div className="border border-white/40 p-3 backdrop-blur-md">
                  <p className="text-amber-200 font-semibold">Форма лица</p>
                  <p className="mt-1 break-words">{r.baseline.faceShape}</p>
                </div>
                <div className="border border-white/40 p-3 backdrop-blur-md">
                  <p className="text-amber-200 font-semibold">Текущий цвет волос</p>
                  <p className="mt-1 break-words">{r.baseline.hairColor}</p>
                </div>
                <div className="border border-white/40 p-3 backdrop-blur-md">
                  <p className="text-amber-200 font-semibold">Цвет глаз</p>
                  <p className="mt-1 break-words">{r.baseline.eyeColor}</p>
                </div>
                <div className="border border-white/40 p-3 backdrop-blur-md">
                  <p className="text-amber-200 font-semibold">Контрастность внешности</p>
                  <p className="mt-1 break-words">{r.baseline.contrastLevel}</p>
                </div>
              </div>
              <div className="border border-amber-200/75 p-3.5 backdrop-blur-md text-[14px] text-white">
                <p className="font-semibold text-amber-200">
                  Подтон кожи: <span className="text-white">{r.baseline.undertone}</span> · Уверенность:{' '}
                  <span className="text-white">{r.baseline.undertoneConfidence}</span>
                </p>
              </div>
              {r.baseline.cannotDetermine.length > 0 && (
                <div className="flex flex-col gap-1.5 text-[14px] text-white">
                  <p className="font-semibold text-amber-200">
                    Что невозможно надёжно определить по одному фото:
                  </p>
                  <ul className="list-disc list-inside flex flex-col gap-1">
                    {r.baseline.cannotDetermine.map((item, idx) => (
                      <li key={idx} className="leading-snug break-words">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </GlassCard>

            <GlassCard variant="gold" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Palette className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient">
                  2. Цвет волос · 5 оттенков для колориста
                </h3>
              </div>
              <p className="text-[14px] text-white leading-relaxed">
                Нажмите на любой оттенок, чтобы перенести его в виртуальную примерочную.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {r.hairColor.recommended.map((shade, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      triggerApply(
                        { hairstyleNote: `Оттенок волос: ${shade.name}` },
                        `Оттенок «${shade.name}»`
                      )
                    }
                    className="text-left border border-amber-200/70 hover:border-amber-200 p-3.5 backdrop-blur-md bg-transparent cursor-pointer flex items-start gap-3 transition-colors min-w-0"
                  >
                    <span
                      className="w-10 h-10 shrink-0 border border-white/80"
                      style={{ backgroundColor: shade.swatchHex || '#8c6d53' }}
                      aria-hidden="true"
                    />
                    <span className="flex flex-col gap-1 min-w-0">
                      <span className="text-[15px] font-bold text-gold-gradient break-words">
                        {shade.name}
                      </span>
                      <span className="text-[14px] text-white leading-snug break-words">
                        {shade.effect}
                      </span>
                      <span className="text-[14px] text-amber-200 font-semibold mt-0.5 inline-flex items-center gap-1">
                        <Wand2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Перенести в примерочную</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              {r.hairColor.caution.length > 0 && (
                <div className="pt-2 border-t border-white/25 flex flex-col gap-2">
                  <p className="text-[14px] font-semibold text-amber-200">
                    3 группы оттенков, с которыми стоит быть осторожнее:
                  </p>
                  <div className="flex flex-col gap-2">
                    {r.hairColor.caution.map((c, idx) => (
                      <div key={idx} className="border border-white/40 p-3 backdrop-blur-md text-[14px] text-white">
                        <p className="font-semibold text-white break-words">{c.group}</p>
                        <p className="mt-0.5 text-white/90 break-words">{c.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[14px] text-white/90 leading-relaxed border-t border-white/25 pt-3 break-words">
                {r.hairColor.coloristNote}
              </p>
            </GlassCard>

            <GlassCard variant="white" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Scissors className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient">
                  3. Стрижка · 3 варианта длины
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {r.haircut.options.map((opt, idx) => (
                  <div key={idx} className="border border-amber-200/65 p-4 backdrop-blur-md flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[16px] font-bold text-gold-gradient break-words">
                        {opt.lengthGroup} · {opt.title}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          triggerApply(
                            { hairstyleNote: `${opt.title} (${opt.endPoint})` },
                            `Стрижка «${opt.title}»`
                          )
                        }
                        className="min-h-[40px] px-3 py-1.5 btn-glass-gold-outline text-[14px] font-semibold text-white cursor-pointer"
                      >
                        В примерочную
                      </button>
                    </div>
                    <p className="text-[14px] text-white break-words">
                      <span className="text-amber-200 font-semibold">Где заканчивается:</span> {opt.endPoint}
                    </p>
                    <p className="text-[14px] text-white break-words">
                      <span className="text-amber-200 font-semibold">Объём у корней:</span> {opt.rootVolume}
                    </p>
                    <p className="text-[14px] text-white break-words">
                      <span className="text-amber-200 font-semibold">Слои, пробор и чёлка:</span> {opt.layersPartingBangs}
                    </p>
                  </div>
                ))}
              </div>
              {r.haircut.clarifyingQuestions.length > 0 && (
                <div className="border-t border-white/25 pt-3 text-[14px] text-white flex flex-col gap-1">
                  <p className="font-semibold text-amber-200">Что важно уточнить перед визитом к мастеру:</p>
                  <ul className="list-disc list-inside flex flex-col gap-1">
                    {r.haircut.clarifyingQuestions.map((q, idx) => (
                      <li key={idx} className="break-words">{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </GlassCard>

            <GlassCard variant="gold" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient">
                  4. Брови и макияж
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px] text-white">
                <div className="border border-white/40 p-3 backdrop-blur-md">
                  <p className="text-amber-200 font-semibold">Форма бровей</p>
                  <p className="mt-1 break-words">{r.browsAndMakeup.browShape}</p>
                </div>
                <div className="border border-white/40 p-3 backdrop-blur-md">
                  <p className="text-amber-200 font-semibold">Куда наносить румяна</p>
                  <p className="mt-1 break-words">{r.browsAndMakeup.blushPlacement}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'day', title: 'Дневная палитра', btn: 'Применить дневной', palette: r.browsAndMakeup.dayPalette },
                  { key: 'evening', title: 'Вечерняя палитра', btn: 'Применить вечерний', palette: r.browsAndMakeup.eveningPalette },
                ].map(({ key, title, btn, palette }) => (
                  <div key={key} className="border border-amber-200/75 p-4 backdrop-blur-md flex flex-col gap-3">
                    <div>
                      <h4 className="text-[16px] font-bold text-gold-gradient">{title}</h4>
                      <p className="text-[14px] text-white/90 mt-0.5 break-words">{palette.mood}</p>
                    </div>
                    <div className="flex flex-col gap-2 text-[14px] text-white">
                      {[
                        { label: 'Помада', text: palette.lipstick, hex: palette.lipstickHex },
                        { label: 'Румяна', text: palette.blush, hex: palette.blushHex },
                        { label: 'Тени', text: palette.eyeshadow, hex: palette.eyeshadowHex },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-7 h-7 shrink-0 border border-white/80"
                            style={{ backgroundColor: row.hex || '#b88b7a' }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="text-amber-200 font-semibold">{row.label}: </span>
                            <span className="break-words">{row.text}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <GoldButton
                      variant="gold-outline"
                      fullWidth
                      onClick={() =>
                        triggerApply(
                          {
                            makeupNote: `${title}: помада — ${palette.lipstick}, румяна — ${palette.blush}, тени — ${palette.eyeshadow}`,
                          },
                          title
                        )
                      }
                    >
                      <Wand2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{btn}</span>
                    </GoldButton>
                  </div>
                ))}
              </div>
              <p className="text-[14px] text-white/90 break-words">{r.browsAndMakeup.noBrandsNote}</p>
            </GlassCard>

            <GlassCard variant="white" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-3.5">
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient">
                  5. Базовый уход (без диагнозов по фото)
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[14px] text-white">
                <div className="border border-amber-200/65 p-3 backdrop-blur-md">
                  <p className="font-bold text-amber-200">Очищение</p>
                  <p className="mt-1 break-words">{r.basicCare.routine.cleansing}</p>
                </div>
                <div className="border border-amber-200/65 p-3 backdrop-blur-md">
                  <p className="font-bold text-amber-200">Увлажнение</p>
                  <p className="mt-1 break-words">{r.basicCare.routine.hydration}</p>
                </div>
                <div className="border border-amber-200/65 p-3 backdrop-blur-md">
                  <p className="font-bold text-amber-200">Защита SPF 30+</p>
                  <p className="mt-1 break-words">{r.basicCare.routine.spf}</p>
                </div>
              </div>
              {r.basicCare.questions.length > 0 && (
                <div className="text-[14px] text-white flex flex-col gap-1">
                  <p className="font-semibold text-amber-200">Контрольные вопросы перед подбором средств:</p>
                  <ul className="list-disc list-inside flex flex-col gap-1">
                    {r.basicCare.questions.map((q, idx) => (
                      <li key={idx} className="break-words">{q}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-[14px] text-white break-words border-t border-white/25 pt-3">
                <span className="font-semibold text-amber-200">Тест-проба:</span> {r.basicCare.patchTestNote}
              </p>
              <p className="text-[14px] text-white break-words">
                <span className="font-semibold text-amber-200">Когда нужен дерматолог:</span> {r.basicCare.dermatologistNote}
              </p>
            </GlassCard>

            <GlassCard variant="gold" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-3.5">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-gold-gradient">
                  6. Свет и ракурс для фото · 3 схемы
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {r.photoLightAndAngles.angles.map((angle, idx) => (
                  <div key={idx} className="border border-white/40 p-4 backdrop-blur-md text-[14px] text-white flex flex-col gap-1.5">
                    <p className="text-[16px] font-bold text-gold-gradient break-words">
                      {angle.title} · {angle.shotType}
                    </p>
                    <p className="break-words"><span className="text-amber-200 font-semibold">Высота телефона:</span> {angle.phoneHeight}</p>
                    <p className="break-words"><span className="text-amber-200 font-semibold">Свет от окна:</span> {angle.windowLight}</p>
                    <p className="break-words"><span className="text-amber-200 font-semibold">Подбородок:</span> {angle.chinPosition}</p>
                    <p className="break-words"><span className="text-amber-200 font-semibold">Дистанция:</span> {angle.distance}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        ) : (
          <div className="lg:col-span-7">
            <GlassCard variant="white" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-3">
              <h3 className="font-display text-[20px] font-bold text-gold-gradient">
                Нужно переснять фотографию
              </h3>
              <p className="text-[15px] text-white leading-relaxed">
                Чтобы не давать неточных советов по неподходящему снимку, рекомендации по волосам, макияжу и оттенкам приостановлены. Загрузите новое селфи анфас при дневном свете от окна без макияжа и фильтров.
              </p>
            </GlassCard>
          </div>
        )}
      </div>

      {r.photoCheck.suitable && r.summaryTable.length > 0 && (
        <GlassCard variant="gold" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
          <h3 className="font-display text-[20px] font-bold text-gold-gradient">
            Сводная таблица паспорта стиля
          </h3>

          <div className="hidden md:block w-full overflow-hidden border border-amber-200/70">
            <table className="w-full border-collapse text-left text-[14px] text-white">
              <thead>
                <tr className="border-b border-amber-200/70">
                  <th className="p-3.5 font-bold text-amber-200">Задача</th>
                  <th className="p-3.5 font-bold text-amber-200">Рекомендация</th>
                  <th className="p-3.5 font-bold text-amber-200">Почему может подойти</th>
                  <th className="p-3.5 font-bold text-amber-200">Что проверить вживую</th>
                </tr>
              </thead>
              <tbody>
                {r.summaryTable.map((row, idx) => (
                  <tr key={idx} className="border-b border-white/25 last:border-b-0 align-top">
                    <td className="p-3.5 font-semibold text-gold-gradient break-words">{row.task}</td>
                    <td className="p-3.5 break-words">{row.recommendation}</td>
                    <td className="p-3.5 break-words">{row.whyFits}</td>
                    <td className="p-3.5 break-words">{row.checkInPerson}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-3">
            {r.summaryTable.map((row, idx) => (
              <div key={idx} className="border border-amber-200/70 p-3.5 backdrop-blur-md flex flex-col gap-1.5 text-[14px] text-white">
                <p className="text-[15px] font-bold text-gold-gradient break-words">{row.task}</p>
                <p className="break-words"><span className="text-amber-200 font-semibold">Рекомендация:</span> {row.recommendation}</p>
                <p className="break-words"><span className="text-amber-200 font-semibold">Почему может подойти:</span> {row.whyFits}</p>
                <p className="break-words"><span className="text-amber-200 font-semibold">Что проверить вживую:</span> {row.checkInPerson}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <GlassModal
        open={posterModalOpen}
        onClose={() => setPosterModalOpen(false)}
        title={record.title}
        subtitle="Постер визуального стиля Siims"
        maxWidthClass="max-w-3xl"
      >
        {record.posterImageUrl && (
          <div className="flex flex-col items-center gap-4">
            <img
              src={record.posterImageUrl}
              alt={`Постер: ${record.title}`}
              className="w-full h-auto max-h-[70vh] object-contain border border-amber-200/60"
            />
            <a
              href={record.posterImageUrl}
              target="_blank"
              rel="noreferrer"
              download
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 btn-gold-solid font-bold text-[15px]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Открыть / скачать постер</span>
            </a>
          </div>
        )}
      </GlassModal>

      <GlassModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Удалить паспорт стиля?"
        subtitle="Действие нельзя отменить. Сгенерированный постер также будет убран из вашей истории."
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col sm:flex-row gap-3 justify-end">
          <GoldButton variant="white-outline" onClick={() => setConfirmDeleteOpen(false)}>
            Отмена
          </GoldButton>
          <GoldButton
            variant="solid"
            disabled={deleting}
            onClick={() => {
              setConfirmDeleteOpen(false);
              void onDelete();
            }}
          >
            {deleting ? 'Удаление...' : 'Подтвердить удаление'}
          </GoldButton>
        </div>
      </GlassModal>
    </div>
  );
}
