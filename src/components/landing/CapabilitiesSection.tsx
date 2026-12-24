import { useEffect, useRef, useState } from 'react';
import { Camera, Gem, Sparkles, Wand2 } from 'lucide-react';
import { useAssets } from '../../context/AssetsContext';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface HallSpec {
  index: string;
  title: string;
  subtitle: string;
  description: string;
  icon: typeof Camera;
  bgKey: 'hallWardrobeBg' | 'hallBeautyBg' | 'hallFittingBg' | 'hallStylistBg';
  fgKey: 'hallWardrobeFg' | 'hallBeautyFg' | 'hallFittingFg' | 'hallStylistFg';
}

const HALLS: HallSpec[] = [
  {
    index: '01',
    title: 'Оцифровка гардероба',
    subtitle: '10 бесплатных загрузок в день',
    description:
      'Загружайте снимки одежды, обуви, аксессуаров и свои портреты. ИИ автоматически определяет оттенок, сезон и теги.',
    icon: Camera,
    bgKey: 'hallWardrobeBg',
    fgKey: 'hallWardrobeFg',
  },
  {
    index: '02',
    title: 'Мои фото и бьюти',
    subtitle: 'Макияж · Причёски · Ракурсы',
    description:
      'Храните фото в полный рост, анфас, профиль и любимые референсы макияжа или укладок рядом с вещами в одном каталоге.',
    icon: Gem,
    bgKey: 'hallBeautyBg',
    fgKey: 'hallBeautyFg',
  },
  {
    index: '03',
    title: 'Примерка 14 референсов',
    subtitle: 'Фото-коллаж · Формат 1K',
    description:
      'Одно ваше фото и до 13 предметов гардероба собираются в единый образ и навсегда сохраняются по прямой ссылке.',
    icon: Wand2,
    bgKey: 'hallFittingBg',
    fgKey: 'hallFittingFg',
  },
  {
    index: '04',
    title: 'Подбор и ИИ-стилист',
    subtitle: 'Сочетания по вашему шкафу',
    description:
      'Автоподбор выбирает подходящие вещи с пояснением, почему они работают вместе, а все элементы можно менять вручную.',
    icon: Sparkles,
    bgKey: 'hallStylistBg',
    fgKey: 'hallStylistFg',
  },
];

function ArchHallCard({
  hall,
  delayMs,
  scrollShift,
}: {
  hall: HallSpec;
  delayMs: number;
  scrollShift: number;
}) {
  const { assets } = useAssets();
  const [visible, setVisible] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const Icon = hall.icon;

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.16 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={resetTilt}
      className="arch-hall-frame mirror-sheen overflow-hidden flex flex-col justify-end min-h-[430px] sm:min-h-[470px] transition-all duration-700"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 32px, 0)',
        transitionDelay: `${delayMs}ms`,
      }}
    >
      <span className="mirror-sheen-layer z-20" aria-hidden="true" />
      <RussianOrnamentCorners variant="gold" size="sm" />

      {/* Layer A: Deep architectural hall PNG from ProTalk Cloud Storage */}
      <img
        src={assets[hall.bgKey]}
        alt={hall.title}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${tilt.x * -10}px, ${tilt.y * -8 + scrollShift * 14}px, 0) scale(1.12)`,
        }}
      />

      {/* Layer B: Transparent-alpha golden bokeh & mist PNG shifting faster for 2.5D depth */}
      <img
        src={assets[hall.fgKey]}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-300 ease-out z-10"
        style={{
          transform: `translate3d(${tilt.x * 16}px, ${tilt.y * 12 + scrollShift * -22}px, 0) scale(1.18)`,
        }}
      />

      {/* Top arch gold badge */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 backdrop-blur-md bg-transparent border border-amber-200/70 rounded-none">
        <Icon className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
        <span className="font-display text-[14px] font-bold text-gold-gradient tabular-nums">
          {hall.index}
        </span>
      </div>

      {/* Bottom dark gradient scrim for crisp legibility over golden arch art */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[62%] pointer-events-none z-[15]"
        style={{
          background:
            'linear-gradient(to top, rgba(2, 16, 32, 0.94) 0%, rgba(2, 20, 40, 0.72) 48%, rgba(2, 20, 40, 0) 100%)',
        }}
      />

      {/* Bottom caption content */}
      <div className="relative z-20 p-5 sm:p-6 pt-12 text-center flex flex-col items-center">
        <p className="text-[14px] text-amber-100 font-medium break-words">
          {hall.subtitle}
        </p>
        <h3 className="mt-1 font-display text-[19px] sm:text-[21px] font-bold text-white leading-tight break-words drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
          {hall.title}
        </h3>
        <p className="mt-2.5 text-[14px] sm:text-[15px] text-white/95 leading-relaxed break-words">
          {hall.description}
        </p>
      </div>
    </div>
  );
}

export function CapabilitiesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [scrollShift, setScrollShift] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let raf = 0;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerDist = (rect.top + rect.height / 2 - window.innerHeight / 2) / Math.max(1, window.innerHeight);
      setScrollShift(Math.max(-1, Math.min(1, centerDist)));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative w-full px-[3%] md:px-[5%] pt-10 pb-16 sm:pt-14 sm:pb-20"
    >
      <div className="mb-10 sm:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-[24px] sm:text-[34px] font-bold text-gold-gradient leading-tight">
            Четыре зала вашего цифрового ателье
          </h2>
          <p className="mt-3 text-[15px] sm:text-[16px] text-white leading-relaxed">
            Арки с многослойным параллаксом, прозрачное стекло и бережное хранение
            вашей коллекции образов в облаке.
          </p>
        </div>
        <p className="text-[14px] text-amber-200 font-medium whitespace-nowrap">
          Гардероб · Бьюти · Примерка
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 sm:gap-7">
        {HALLS.map((hall, idx) => (
          <ArchHallCard
            key={hall.index}
            hall={hall}
            delayMs={idx * 90}
            scrollShift={scrollShift}
          />
        ))}
      </div>
    </section>
  );
}
