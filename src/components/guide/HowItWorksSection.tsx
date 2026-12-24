import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Maximize2 } from 'lucide-react';
import { useAssets } from '../../context/AssetsContext';
import { useAuth } from '../../context/AuthContext';
import { useAppModal } from '../../context/AppModalContext';
import type { AppView } from '../../types/studio';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';
import { GoldButton } from '../ui/GoldButton';
import { GUIDE_STEPS, type GuideImageItem, type GuideStepSpec } from './guideData';
import { StepPreviewModal } from './StepPreviewModal';

interface HowItWorksSectionProps {
  onNavigate: (view: AppView) => void;
}

function InteractiveGuideImage({
  item,
  scrollProgress,
  tiltSign = 1,
  onOpen,
}: {
  item: GuideImageItem;
  scrollProgress: number;
  tiltSign?: number;
  onOpen: (item: GuideImageItem, url: string) => void;
}) {
  const { assets } = useAssets();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const url = assets[item.assetKey];

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  };

  const reset = () => setTilt({ x: 0, y: 0 });
  const driftY = (scrollProgress - 0.5) * -14 * tiltSign;

  return (
    <button
      type="button"
      onClick={() => url && onOpen(item, url)}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      aria-label={`Открыть: ${item.label}`}
      className="group relative z-10 w-full text-left overflow-hidden border border-amber-200/70 hover:border-amber-200 rounded-none bg-transparent mirror-sheen cursor-pointer transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 shadow-[0_28px_70px_rgba(1,12,26,0.55)]"
      style={{
        transform: `perspective(1400px) rotateY(${tilt.x * 2.8}deg) rotateX(${tilt.y * -2.8}deg) translate3d(0, ${driftY * 0.25}px, 0)`,
      }}
    >
      <RussianOrnamentCorners variant="gold" size="sm" />
      <span className="mirror-sheen-layer z-20" aria-hidden="true" />

      <div className="relative w-full aspect-[4/3] overflow-hidden bg-transparent">
        {url ? (
          <img
            src={url}
            alt={item.alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            style={{
              transform: `translate3d(${tilt.x * -6}px, ${tilt.y * -5 + driftY * 0.25}px, 0) scale(1.03)`,
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6 text-[15px] text-white/80">
            Загружается кадр с ИИркой…
          </div>
        )}

        {/* Crisp bottom contrast scrim so white captions remain effortlessly legible */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[34%] pointer-events-none z-10"
          style={{
            background:
              'linear-gradient(to top, rgba(2, 16, 32, 0.90) 0%, rgba(2, 20, 40, 0.45) 58%, rgba(2, 20, 40, 0) 100%)',
          }}
        />

        {/* Subtle expand affordance */}
        <span
          aria-hidden="true"
          className="absolute top-3.5 right-3.5 z-20 w-10 h-10 flex items-center justify-center backdrop-blur-md bg-transparent border border-amber-200/70 text-white opacity-85 group-hover:opacity-100 transition-opacity"
        >
          <Maximize2 className="w-4 h-4" />
        </span>

        {/* Spacious caption bar */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6">
          <p className="text-[16px] sm:text-[18px] font-semibold text-white leading-tight drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
            {item.label}
          </p>
          <p className="mt-1 text-[14px] sm:text-[15px] text-white/95 leading-snug break-words">
            {item.caption}
          </p>
        </div>
      </div>
    </button>
  );
}

function TimelineBadge({ number }: { number: string }) {
  return (
    <div
      aria-hidden="true"
      className="hidden lg:flex relative z-20 items-center justify-center w-12 h-12 mx-auto backdrop-blur-md border border-amber-200/85 rounded-none"
    >
      <span className="font-display text-[16px] font-bold text-gold-gradient tabular-nums">
        {number}
      </span>
    </div>
  );
}

function StepRow({
  step,
  index,
  scrollProgress,
  onOpenImage,
}: {
  step: GuideStepSpec;
  index: number;
  scrollProgress: number;
  onOpenImage: (item: GuideImageItem, url: string) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [mobileVariant, setMobileVariant] = useState<0 | 1>(0);
  const isReversed = index % 2 === 1;
  const isDual = step.images.length === 2;

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={rowRef}
      className="relative flex flex-col gap-7 sm:gap-9 transition-all duration-700"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 34px, 0)',
      }}
    >
      {/* Text header split cleanly LEFT & RIGHT of the 50% golden timeline rail — ZERO overlap! */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] gap-4 lg:gap-0 items-center">
        {isReversed ? (
          <>
            <div className="lg:pr-8 lg:text-right flex flex-col lg:items-end justify-center order-2 lg:order-1">
              <p className="text-[15px] sm:text-[16px] text-white/95 leading-relaxed max-w-xl break-words">
                {step.description}
              </p>
              <div className="mt-3 pt-2.5 border-t border-amber-200/40 max-w-xl text-[14px] text-amber-100 leading-snug lg:text-right">
                {step.tip}
              </div>
            </div>

            <div className="hidden lg:block order-2">
              <TimelineBadge number={step.number} />
            </div>

            <div className="lg:pl-8 flex flex-col justify-center order-1 lg:order-3">
              <p className="text-[14px] text-amber-200 font-medium tabular-nums">
                Шаг {step.number} · {step.kicker}
              </p>
              <h3 className="mt-1.5 font-display text-[23px] sm:text-[32px] font-bold text-white leading-tight break-words max-w-xl">
                {step.title}
              </h3>
            </div>
          </>
        ) : (
          <>
            <div className="lg:pr-8 lg:text-right flex flex-col lg:items-end justify-center order-1">
              <p className="text-[14px] text-amber-200 font-medium tabular-nums">
                Шаг {step.number} · {step.kicker}
              </p>
              <h3 className="mt-1.5 font-display text-[23px] sm:text-[32px] font-bold text-white leading-tight break-words max-w-xl">
                {step.title}
              </h3>
            </div>

            <div className="hidden lg:block order-2">
              <TimelineBadge number={step.number} />
            </div>

            <div className="lg:pl-8 flex flex-col justify-center order-3">
              <p className="text-[15px] sm:text-[16px] text-white/95 leading-relaxed max-w-xl break-words">
                {step.description}
              </p>
              <div className="mt-3 pt-2.5 border-t border-amber-200/40 max-w-xl text-[14px] text-amber-100 leading-snug">
                {step.tip}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Photo showcase:
          - Step 02 (2 photos): two LARGE symmetrical frames flanking the center rail (2x bigger relative scale).
          - Steps 01, 03, 04 (1 photo): monumental full-width centered frame (~920px wide — 4x+ larger area!). */}
      {isDual ? (
        <>
          <div className="grid grid-cols-2 gap-2 sm:hidden" role="tablist" aria-label="Варианты второго шага">
            <button
              type="button"
              role="tab"
              aria-selected={mobileVariant === 0}
              onClick={() => setMobileVariant(0)}
              className={`min-h-[42px] px-2 text-[14px] font-semibold rounded-none cursor-pointer ${
                mobileVariant === 0 ? 'btn-gold-solid' : 'btn-glass-gold-outline text-white'
              }`}
            >
              Дома
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileVariant === 1}
              onClick={() => setMobileVariant(1)}
              className={`min-h-[42px] px-2 text-[14px] font-semibold rounded-none cursor-pointer ${
                mobileVariant === 1 ? 'btn-gold-solid' : 'btn-glass-gold-outline text-white'
              }`}
            >
              В бутике
            </button>
          </div>

          <div className="sm:hidden">
            <InteractiveGuideImage
              item={step.images[mobileVariant]}
              scrollProgress={scrollProgress}
              onOpen={onOpenImage}
            />
          </div>

          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] gap-5 lg:gap-0 items-stretch">
            <div className="lg:pr-5 flex items-stretch">
              <InteractiveGuideImage
                item={step.images[0]}
                scrollProgress={scrollProgress}
                tiltSign={1}
                onOpen={onOpenImage}
              />
            </div>
            <div className="hidden lg:block" aria-hidden="true" />
            <div className="lg:pl-5 flex items-stretch">
              <InteractiveGuideImage
                item={step.images[1]}
                scrollProgress={scrollProgress}
                tiltSign={-1}
                onOpen={onOpenImage}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="w-full max-w-[960px] mx-auto relative z-10">
          <InteractiveGuideImage
            item={step.images[0]}
            scrollProgress={scrollProgress}
            tiltSign={isReversed ? -1 : 1}
            onOpen={onOpenImage}
          />
        </div>
      )}
    </div>
  );
}

export function HowItWorksSection({ onNavigate }: HowItWorksSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { user } = useAuth();
  const { openAuth } = useAppModal();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [preview, setPreview] = useState<{ item: GuideImageItem; url: string } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setScrollProgress(0.5);
      return;
    }

    let raf = 0;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, rect.height + window.innerHeight * 0.4);
      const passed = window.innerHeight * 0.72 - rect.top;
      setScrollProgress(Math.max(0, Math.min(1, passed / total)));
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

  const handleStart = () => {
    if (user) onNavigate('wardrobe');
    else openAuth('register');
  };

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-label="Как пользоваться Siims по шагам с моделью ИИрка"
      className="relative w-full px-[3%] md:px-[4%] lg:px-[5%] py-16 sm:py-24 overflow-hidden"
    >
      {/* Section heading */}
      <div className="max-w-3xl mx-auto text-center mb-14 sm:mb-20">
        <p className="text-[14px] text-amber-200 font-medium">
          Пошаговый маршрут · Вместе с моделью ИИрка
        </p>
        <h2 className="mt-2 font-display text-[26px] sm:text-[38px] font-bold text-gold-gradient leading-tight">
          От вашего фото до готового образа за 4 шага
        </h2>
        <p className="mt-3 text-[15px] sm:text-[16px] text-white/95 leading-relaxed">
          На примере нашей модели ИИрки показываем, как легко оцифровать шкаф, примерить вещь
          прямо в магазине и получить фото-коллаж с макияжем и аксессуарами.
        </p>
      </div>

      {/* Continuous 50% golden silk thread behind all photos, cleanly separated from ALL text columns */}
      <div className="relative w-full max-w-[1640px] mx-auto">
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-6 bottom-6 left-1/2 -translate-x-1/2 w-[2px] bg-white/15 overflow-hidden pointer-events-none z-0"
        >
          <div
            className="w-full h-full origin-top"
            style={{
              background: 'linear-gradient(to bottom, #fff4b5 0%, #f6c940 50%, #c98916 100%)',
              transform: `scaleY(${Math.max(0.04, scrollProgress)})`,
              boxShadow: '0 0 14px rgba(246, 201, 64, 0.75)',
            }}
          />
        </div>

        <div className="flex flex-col gap-20 sm:gap-24 lg:gap-28">
          {GUIDE_STEPS.map((step, idx) => (
            <StepRow
              key={step.id}
              step={step}
              index={idx}
              scrollProgress={scrollProgress}
              onOpenImage={(item, url) => setPreview({ item, url })}
            />
          ))}
        </div>
      </div>

      {/* Action CTA */}
      <div className="mt-16 sm:mt-20 flex flex-col items-center gap-3 text-center">
        <GoldButton variant="solid" onClick={handleStart}>
          <span>{user ? 'Перейти в мой гардероб' : 'Попробовать с ИИркой бесплатно'}</span>
          <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
        </GoldButton>
        <p className="text-[14px] text-white/85">
          Нажмите на любой кадр, чтобы рассмотреть детали крупно
        </p>
      </div>

      <StepPreviewModal
        imageUrl={preview?.url ?? null}
        title={preview ? `Шаг · ${preview.item.label}` : ''}
        caption={preview?.item.caption ?? ''}
        onClose={() => setPreview(null)}
      />
    </section>
  );
}
