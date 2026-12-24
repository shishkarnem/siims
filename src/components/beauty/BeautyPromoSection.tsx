import { type CSSProperties, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppModal } from '../../context/AppModalContext';
import { useAssets, type AssetUrlMap } from '../../context/AssetsContext';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';

interface ModuleItem {
  assetKey: keyof AssetUrlMap;
  title: string;
  desc: string;
  alt: string;
}

interface SwatchOption {
  id: string;
  category: 'hair' | 'makeup';
  groupLabel: string;
  name: string;
  hex: string;
  assetKey: keyof AssetUrlMap;
}

const MODULES: ModuleItem[] = [
  {
    assetKey: 'beautyModPhoto',
    title: 'Проверка качества фото',
    desc: 'Сначала оцениваем анфас, дневной свет и отсутствие фильтров. По неподходящему кадру ничего не выдумываем.',
    alt: 'Иллюстрация проверки качества фотографии',
  },
  {
    assetKey: 'beautyModHairColor',
    title: '5 оттенков волос',
    desc: 'Понятные ориентиры для колориста с эффектом и 3 группы оттенков, требующие осторожности.',
    alt: 'Иллюстрация палитры оттенков волос',
  },
  {
    assetKey: 'beautyModHaircut',
    title: '3 длины стрижки',
    desc: 'Короткая, средняя и длинная: линия окончания, объём у корней, слои, пробор и чёлка.',
    alt: 'Иллюстрация инструментов для стрижки',
  },
  {
    assetKey: 'beautyModMakeup',
    title: 'Брови и 2 палитры',
    desc: 'Форма бровей, схема румян и дневной / вечерний макияж без привязки к брендам.',
    alt: 'Иллюстрация палетки макияжа',
  },
  {
    assetKey: 'beautyModCare',
    title: 'Бережный базовый уход',
    desc: 'Мягкое очищение, увлажнение и SPF 30+. Без диагнозов по фото и с вопросами безопасности.',
    alt: 'Иллюстрация базового ухода за кожей',
  },
  {
    assetKey: 'beautyModLight',
    title: '3 схемы света и ракурса',
    desc: 'Высота телефона, свет от окна, положение подбородка и дистанция для крупного и поясного кадра.',
    alt: 'Иллюстрация кольцевого света для фото',
  },
];

const HAIR_SWATCHES: SwatchOption[] = [
  {
    id: 'hair-beige',
    category: 'hair',
    groupLabel: 'Оттенок волос',
    name: 'Тёплый бежево-русый',
    hex: '#A98B70',
    assetKey: 'beautyHairBeige',
  },
  {
    id: 'hair-honey',
    category: 'hair',
    groupLabel: 'Оттенок волос',
    name: 'Медовый каштан',
    hex: '#7A5438',
    assetKey: 'beautyHairHoney',
  },
  {
    id: 'hair-chocolate',
    category: 'hair',
    groupLabel: 'Оттенок волос',
    name: 'Ореховый шоколад',
    hex: '#5A3E2B',
    assetKey: 'beautyHairChocolate',
  },
  {
    id: 'hair-champagne',
    category: 'hair',
    groupLabel: 'Оттенок волос',
    name: 'Шампань-блонд',
    hex: '#D2BC9B',
    assetKey: 'beautyHairChampagne',
  },
  {
    id: 'hair-espresso',
    category: 'hair',
    groupLabel: 'Оттенок волос',
    name: 'Мягкий эспрессо',
    hex: '#3D2B22',
    assetKey: 'beautyHairEspresso',
  },
];

const MAKEUP_SWATCHES: SwatchOption[] = [
  {
    id: 'makeup-day-rose',
    category: 'makeup',
    groupLabel: 'Дневной макияж',
    name: 'День · роза',
    hex: '#C2827A',
    assetKey: 'beautyMakeupDayRose',
  },
  {
    id: 'makeup-day-peach',
    category: 'makeup',
    groupLabel: 'Дневной макияж',
    name: 'День · персик',
    hex: '#D59882',
    assetKey: 'beautyMakeupDayPeach',
  },
  {
    id: 'makeup-eve-berry',
    category: 'makeup',
    groupLabel: 'Вечерний макияж',
    name: 'Вечер · ягода',
    hex: '#7E3440',
    assetKey: 'beautyMakeupEveBerry',
  },
  {
    id: 'makeup-eve-bronze',
    category: 'makeup',
    groupLabel: 'Вечерний макияж',
    name: 'Вечер · бронза',
    hex: '#8F684B',
    assetKey: 'beautyMakeupEveBronze',
  },
];

const ALL_VARIANTS: SwatchOption[] = [...HAIR_SWATCHES, ...MAKEUP_SWATCHES];
const AUTO_SEQUENCE: string[] = ['base', ...ALL_VARIANTS.map((v) => v.id)];

const PORTRAIT_SOFT_MASK_STYLE: CSSProperties = {
  WebkitMaskImage:
    'linear-gradient(to right, transparent 0%, transparent 8%, black 15%, black 85%, transparent 92%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 3.5%, black 58%, rgba(0,0,0,0.45) 74%, transparent 89%)',
  WebkitMaskComposite: 'source-in',
  maskImage:
    'linear-gradient(to right, transparent 0%, transparent 8%, black 15%, black 85%, transparent 92%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 3.5%, black 58%, rgba(0,0,0,0.45) 74%, transparent 89%)',
  maskComposite: 'intersect',
};

const PASSPORT_FEATURES = [
  'Деликатный тон без оценочных ярлыков',
  'Сводная таблица на 4 колонки',
  'Готовый постер-инфографика',
  'Сохранение всех разборов в личной истории',
];

export function BeautyPromoSection() {
  const { user } = useAuth();
  const { openAuth } = useAppModal();
  const { assets } = useAssets();
  const navigate = useNavigate();

  const [activeId, setActiveId] = useState<string>('base');
  const [autoPlay, setAutoPlay] = useState<boolean>(true);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = AUTO_SEQUENCE.indexOf(prev);
        return AUTO_SEQUENCE[(idx + 1) % AUTO_SEQUENCE.length];
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const activeVariant = ALL_VARIANTS.find((v) => v.id === activeId) ?? null;

  const handleSelectSwatch = (id: string) => {
    setAutoPlay(false);
    setActiveId((prev) => (prev === id ? 'base' : id));
  };

  const handleReset = () => {
    setAutoPlay(false);
    setActiveId('base');
  };

  const handleToggleAutoPlay = () => {
    setAutoPlay((prev) => !prev);
  };

  const handleOpen = () => {
    if (user) {
      navigate('/studio?tab=beauty');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      openAuth('login');
    }
  };

  return (
    <section
      id="beauty-passport"
      aria-labelledby="beauty-passport-title"
      className="relative w-full px-[3%] md:px-[5%] py-16 md:py-24 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-10 md:gap-14">
        <div className="flex flex-col items-center text-center gap-4 max-w-3xl mx-auto">
          <p className="text-[14px] font-semibold tracking-wider uppercase text-amber-200">
            Новый инструмент ателье · 10 ИИрок
          </p>
          <h2
            id="beauty-passport-title"
            className="font-display text-[28px] sm:text-[40px] lg:text-[46px] font-bold text-gold-gradient leading-tight"
          >
            Паспорт визуального стиля и бьюти-разбор
          </h2>
          <p className="text-[16px] sm:text-[18px] text-white leading-relaxed">
            Загрузите селфи анфас и получите структурированный разбор внешности, сводную таблицу рекомендаций и готовый постер-инфографику с переносимыми в примерочную оттенками.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {MODULES.map((mod) => (
            <GlassCard
              key={mod.title}
              variant="gold"
              ornamentSize="sm"
              className="group flat-on-mobile max-md:p-5 flex flex-col items-center text-center gap-3.5"
            >
              <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center bg-transparent shrink-0">
                <img
                  src={assets[mod.assetKey]}
                  alt={mod.alt}
                  loading="lazy"
                  className="relative z-10 w-full h-full object-contain bg-transparent transition-transform duration-500 ease-out group-hover:scale-105 group-hover:-translate-y-1.5 drop-shadow-[0_12px_22px_rgba(240,187,74,0.20)]"
                />
              </div>
              <h3 className="font-display text-[20px] font-bold text-gold-gradient leading-snug">
                {mod.title}
              </h3>
              <p className="text-[15px] text-white leading-relaxed break-words">
                {mod.desc}
              </p>
            </GlassCard>
          ))}
        </div>

        <GlassCard
          variant="white"
          ornamentSize="lg"
          className="flat-on-mobile max-md:p-4 sm:p-8 lg:p-10"
        >
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col gap-6 min-w-0">
              <div className="flex flex-col gap-2">
                <h3 className="font-display text-[24px] sm:text-[28px] font-bold text-gold-gradient leading-tight">
                  Живые палитры в один клик
                </h3>
                <p className="text-[15px] sm:text-[16px] text-white leading-relaxed">
                  Оттенки и макияж автоматически меняются каждые 4 секунды. Нажмите на любой вариант — показ остановится на выбранном образе.
                </p>
              </div>

              <div className="hidden lg:flex flex-col gap-2.5">
                <p className="text-[14px] font-semibold text-amber-200">
                  5 оттенков волос — нажмите для примерки:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HAIR_SWATCHES.map((sw) => {
                    const isActive = activeId === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => handleSelectSwatch(sw.id)}
                        aria-pressed={isActive}
                        className={`flex items-center gap-2.5 border p-2.5 backdrop-blur-md min-w-0 text-left transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'border-amber-200 ring-1 ring-amber-200/80 shadow-[0_0_20px_rgba(240,187,74,0.28)]'
                            : 'border-white/40 hover:border-amber-200/80'
                        }`}
                      >
                        <span
                          className="w-7 h-7 shrink-0 border border-white/80"
                          style={{ backgroundColor: sw.hex }}
                          aria-hidden="true"
                        />
                        <span className="text-[14px] text-white leading-tight break-words">
                          {sw.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="hidden lg:flex flex-col gap-2.5">
                <p className="text-[14px] font-semibold text-amber-200">
                  Дневная и вечерняя палитра макияжа:
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {MAKEUP_SWATCHES.map((sw) => {
                    const isActive = activeId === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => handleSelectSwatch(sw.id)}
                        aria-pressed={isActive}
                        className={`flex items-center gap-2 border p-2.5 backdrop-blur-md min-w-0 text-left transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'border-amber-200 ring-1 ring-amber-200/80 shadow-[0_0_20px_rgba(240,187,74,0.28)]'
                            : 'border-amber-200/50 hover:border-amber-200'
                        }`}
                      >
                        <span
                          className="w-6 h-6 shrink-0 border border-white/80"
                          style={{ backgroundColor: sw.hex }}
                          aria-hidden="true"
                        />
                        <span className="text-[14px] text-white leading-tight break-words">
                          {sw.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-amber-200/40 pt-5 flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {PASSPORT_FEATURES.map((item) => (
                    <p
                      key={item}
                      className="text-[15px] text-white border-b border-white/20 pb-2 leading-snug"
                    >
                      {item}
                    </p>
                  ))}
                </div>
                <GoldButton
                  variant="solid"
                  fullWidth
                  onClick={handleOpen}
                  className="mt-1"
                >
                  <span>Создать паспорт стиля · 10 ИИрок</span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </GoldButton>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6 flex flex-col items-center gap-2 min-w-0 w-full">
              <div className="relative w-full max-w-[540px] mx-auto px-11 sm:px-14 lg:px-0">
                {/* Mobile game-like vertical hair swatches (top-left) */}
                <div
                  role="group"
                  aria-label="Оттенки волос"
                  className="lg:hidden absolute top-2 left-0 z-20 flex flex-col gap-2"
                >
                  {HAIR_SWATCHES.map((sw) => {
                    const isActive = activeId === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => handleSelectSwatch(sw.id)}
                        aria-label={sw.name}
                        aria-pressed={isActive}
                        title={sw.name}
                        className={`w-10 h-10 p-1.5 rounded-none border backdrop-blur-md bg-transparent flex items-center justify-center transition-all duration-300 cursor-pointer active:scale-95 ${
                          isActive
                            ? 'border-amber-200 ring-1 ring-amber-200/90 shadow-[0_0_16px_rgba(240,187,74,0.45)] scale-105'
                            : 'border-white/50 hover:border-amber-200/80'
                        }`}
                      >
                        <span
                          className="w-full h-full border border-white/85 block"
                          style={{ backgroundColor: sw.hex }}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Mobile game-like vertical makeup swatches (top-right) */}
                <div
                  role="group"
                  aria-label="Палитры макияжа"
                  className="lg:hidden absolute top-2 right-0 z-20 flex flex-col gap-2"
                >
                  {MAKEUP_SWATCHES.map((sw) => {
                    const isActive = activeId === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => handleSelectSwatch(sw.id)}
                        aria-label={sw.name}
                        aria-pressed={isActive}
                        title={sw.name}
                        className={`w-10 h-10 p-1.5 rounded-none border backdrop-blur-md bg-transparent flex items-center justify-center transition-all duration-300 cursor-pointer active:scale-95 ${
                          isActive
                            ? 'border-amber-200 ring-1 ring-amber-200/90 shadow-[0_0_16px_rgba(240,187,74,0.45)] scale-105'
                            : 'border-amber-200/55 hover:border-amber-200'
                        }`}
                      >
                        <span
                          className="w-full h-full border border-white/85 block"
                          style={{ backgroundColor: sw.hex }}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                <div
                  className="relative w-full aspect-[3/4] mx-auto bg-transparent overflow-hidden"
                  style={PORTRAIT_SOFT_MASK_STYLE}
                >
                  <img
                    src={assets.beautyModelBase}
                    alt="Модель ИИрка — базовый образ"
                    className={`absolute inset-0 w-full h-full object-contain object-center bg-transparent transition-opacity duration-700 ease-out select-none pointer-events-none ${
                      activeId === 'base' ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {ALL_VARIANTS.map((variant) => {
                    const isActive = activeId === variant.id;
                    return (
                      <img
                        key={variant.id}
                        src={assets[variant.assetKey]}
                        alt={`Модель ИИрка — ${variant.name}`}
                        loading="eager"
                        className={`absolute inset-0 w-full h-full object-contain object-center bg-transparent transition-opacity duration-700 ease-out select-none pointer-events-none ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="relative z-20 -mt-10 sm:-mt-16 w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2.5 border border-amber-200/60 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className="w-5 h-5 shrink-0 border border-white/80 transition-colors duration-300"
                    style={{ backgroundColor: activeVariant?.hex ?? 'transparent' }}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] font-semibold text-amber-200 leading-tight truncate">
                      {activeVariant ? activeVariant.groupLabel : 'Базовый образ'}
                    </span>
                    <span className="text-[14px] text-white leading-tight truncate">
                      {activeVariant ? activeVariant.name : 'ИИрка · натуральный'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleAutoPlay}
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[14px] transition-colors cursor-pointer shrink-0 ${
                      autoPlay
                        ? 'border-amber-200 text-amber-200 hover:border-white hover:text-white'
                        : 'border-white/60 text-white hover:border-amber-200 hover:text-amber-200'
                    }`}
                    aria-label={autoPlay ? 'Остановить автопоказ' : 'Запустить автопоказ'}
                  >
                    {autoPlay ? (
                      <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span className="max-sm:hidden">{autoPlay ? 'Пауза' : 'Автопоказ'}</span>
                  </button>

                  {activeVariant && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1.5 border border-white/60 hover:border-amber-200 px-2.5 py-1.5 text-[14px] text-white hover:text-amber-200 transition-colors cursor-pointer shrink-0"
                      aria-label="Сбросить к базовому образу"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="max-sm:hidden">Сброс</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
