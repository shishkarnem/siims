import { useRef, type CSSProperties } from 'react';
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAssets } from '../../context/AssetsContext';
import { useAppModal } from '../../context/AppModalContext';
import { useScrollParallax } from '../../hooks/useScrollParallax';
import type { AppView } from '../../types/studio';
import { GoldButton } from '../ui/GoldButton';
import { LookCalloutsDesktop, LookCalloutsMobile } from './LookCallouts';
import { BASE_BACKDROP_GRADIENT, STYLED_LOOKS } from './parallaxData';

interface HeroSectionProps {
  onNavigate: (view: AppView) => void;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Unified Hero -> Styled Look Runway sticky stage.
 * - Uses REAL layout height (NOT CSS scale()) for the 2x -> 1x zoom so scrolling back up
 *   NEVER gets stuck on a blurry low-resolution GPU texture!
 * - All 4 models & 4 transparent-edge interior PNGs come directly from ProTalk Cloud Storage.
 * - Mobile places buttons above the face on Hero and callouts in the 4 open outer corners on Runway.
 */
export function HeroSection({ onNavigate }: HeroSectionProps) {
  const { user } = useAuth();
  const { assets } = useAssets();
  const { openAuth } = useAppModal();
  const trackRef = useRef<HTMLElement>(null);

  const { progress, pointerX, pointerY, reducedMotion } = useScrollParallax(trackRef);

  // Smooth transition: 0 = Hero (2x upper-torso portrait), 1 = Full-body Runway Stage
  const toRunway = easeInOutCubic(clamp01((progress - 0.02) / 0.14));

  const heroOpacity = reducedMotion ? 1 : clamp01(1 - (progress - 0.01) / 0.10);
  const heroShiftY = reducedMotion ? 0 : toRunway * -44;

  const runwayUiOpacity = reducedMotion ? 1 : clamp01((progress - 0.10) / 0.08);
  const runwayUiShiftY = reducedMotion ? 0 : (1 - easeOutCubic(clamp01((progress - 0.10) / 0.10))) * 22;

  let activeIdx = 0;
  for (let i = 0; i < STYLED_LOOKS.length; i++) {
    if (progress >= STYLED_LOOKS[i].timeline[0] + 0.04) activeIdx = i + 1;
  }
  const activeLook = activeIdx > 0 ? STYLED_LOOKS[activeIdx - 1] : null;

  const lookStates = STYLED_LOOKS.map((look) => {
    const [flyInStart, snapStart, snapFull, holdEnd, unsnapEnd, flyOutEnd] = look.timeline;
    const isFinal = look.id === 'evening';

    if (reducedMotion) {
      const inRange = progress >= flyInStart && (isFinal || progress < flyOutEnd);
      return {
        dressOpacity: 0,
        fullOpacity: inRange ? 1 : 0,
        bgOpacity: inRange ? 1 : 0,
        calloutOpacity: inRange ? 1 : 0,
        tx: 0,
        ty: 0,
        rot: 0,
        sc: 1,
      };
    }

    const enterT = easeOutCubic(clamp01((progress - flyInStart) / Math.max(0.001, snapStart - flyInStart)));
    const snapT = easeInOutCubic(clamp01((progress - snapStart) / Math.max(0.001, snapFull - snapStart)));
    const unsnapT = isFinal
      ? 0
      : easeInOutCubic(clamp01((progress - holdEnd) / Math.max(0.001, unsnapEnd - holdEnd)));
    const exitMoveT = isFinal
      ? 0
      : easeInOutCubic(clamp01((progress - holdEnd) / Math.max(0.001, flyOutEnd - holdEnd)));
    const exitFadeT = isFinal
      ? 0
      : clamp01((progress - unsnapEnd) / Math.max(0.001, flyOutEnd - unsnapEnd));

    const fullOpacity = clamp01(snapT * (1 - unsnapT));
    const bgOpacity = clamp01((enterT * 0.4 + snapT * 0.6) * (1 - exitFadeT));
    const calloutOpacity = clamp01(((snapT - 0.15) / 0.85) * (1 - unsnapT));

    let dressOpacity = 0;
    let tx = 0;
    let ty = 0;
    let rot = 0;
    let sc = 1;

    if (progress < snapStart) {
      // Real transparent dress glides smoothly from right / left / bottom onto ИИрка
      dressOpacity = progress <= flyInStart ? 0 : easeOutCubic(clamp01(enterT * 2.2));
      tx = look.enterFrom.x * (1 - enterT);
      ty = look.enterFrom.y * (1 - enterT);
      rot = look.enterFrom.rotate * (1 - enterT);
      sc = look.enterFrom.scale + (1 - look.enterFrom.scale) * enterT;
    } else if (progress < snapFull) {
      // Dress sits squarely on ИИрка while cross-fading into the complete styled look
      dressOpacity = clamp01(1 - snapT);
      tx = 0;
      ty = 0;
      rot = 0;
      sc = 1;
    } else if (!isFinal && progress >= holdEnd && progress < flyOutEnd) {
      // Dress peels off immediately with motion — zero standing-still blink
      dressOpacity = clamp01(unsnapT * 1.6) * (1 - exitFadeT);
      tx = look.exitTo.x * exitMoveT;
      ty = look.exitTo.y * exitMoveT;
      rot = look.exitTo.rotate * exitMoveT;
      sc = 1 + (look.exitTo.scale - 1) * exitMoveT;
    }

    return { dressOpacity, fullOpacity, bgOpacity, calloutOpacity, tx, ty, rot, sc };
  });

  const maxFullOpacity = Math.max(0, ...lookStates.map((s) => s.fullOpacity));
  const maxBgOpacity = Math.max(0, ...lookStates.map((s) => s.bgOpacity));
  const baseOpacity = clamp01(1 - maxFullOpacity);
  const baseInteriorOpacity = clamp01(1 - maxBgOpacity * 0.95);

  let activeCalloutIdx = -1;
  let activeCalloutOpacity = 0;
  for (let i = 0; i < lookStates.length; i++) {
    if (lookStates[i].calloutOpacity > activeCalloutOpacity) {
      activeCalloutOpacity = lookStates[i].calloutOpacity;
      activeCalloutIdx = i;
    }
  }

  // Real layout sizing (NO CSS scale()!) so scrolling back up always renders razor-sharp native pixels!
  const zoomFactor = reducedMotion ? 1 : 2 - toRunway;
  const desktopHeightVh = 82 * zoomFactor;
  const desktopTopVh = reducedMotion ? 9 : 11 - 2 * toRunway;
  const heroOffsetDesktopVw = 15;
  const womanXvw = reducedMotion
    ? 0
    : heroOffsetDesktopVw * (1 - toRunway) + Math.sin(clamp01((progress - 0.16) / 0.84) * Math.PI * 2) * -1.1 * toRunway;
  const womanDriftY = reducedMotion
    ? 0
    : Math.sin(progress * Math.PI * 2) * (2 + 4 * toRunway) + pointerY * (2 + 2.5 * toRunway);
  const womanPointerX = reducedMotion ? 0 : pointerX * (5 + 3 * toRunway);

  // Mobile layout math:
  // Hero (toRunway=0): top buttons end ~39svh, ИИрка starts below at ~41svh (face 100% clear!).
  // Runway (toRunway=1): full body centered from 15svh..64svh (49svh tall), leaving room below her feet
  // for a crisp 3-line look description + slim jump buttons above the bottom navbar.
  const mobileHeightSvh = reducedMotion ? 49 : 88 - 39 * toRunway;
  const mobileTopSvh = reducedMotion ? 15 : 41 - 26 * toRunway;

  const interiorScale = reducedMotion ? 1.02 : 1.06 - progress * 0.05;
  const interiorDriftX = reducedMotion ? 0 : pointerX * -14;
  const interiorDriftY = reducedMotion ? 0 : (progress - 0.5) * -26 + pointerY * -8;
  const titleDriftX = reducedMotion ? 0 : (progress - 0.5) * -50 + pointerX * -10;

  const jumpToProgress = (targetProgress: number) => {
    const el = trackRef.current;
    if (!el) return;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const top = el.getBoundingClientRect().top + window.scrollY + scrollable * targetProgress;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const handlePrimaryAction = () => {
    if (user) onNavigate('studio');
    else openAuth('register');
  };

  return (
    <section
      id="hero-runway"
      ref={trackRef}
      aria-label="Салон Siims и живая смена полных образов"
      className="relative w-full min-h-[540vh]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* LAYER 0: Dynamic color-matched royal-sapphire gradient canvas */}
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{ background: BASE_BACKDROP_GRADIENT }}
          aria-hidden="true"
        />
        {STYLED_LOOKS.map((look, i) => (
          <div
            key={`bg-grad-${look.id}`}
            className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-300"
            style={{
              background: look.backdropGradient,
              opacity: lookStates[i].bgOpacity,
            }}
            aria-hidden="true"
          />
        ))}

        {/* LAYER 1: Transparent-edge PNG interior backdrops from ProTalk Cloud Storage */}
        <div
          className="absolute inset-0 pointer-events-none z-[1] overflow-hidden"
          style={{
            transform: `translate3d(${interiorDriftX}px, ${interiorDriftY}px, 0) scale(${interiorScale})`,
          }}
          aria-hidden="true"
        >
          <img
            src={assets.interiorBase}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover bg-transparent transition-opacity duration-500"
            style={{ opacity: baseInteriorOpacity * 0.72 }}
          />
          {STYLED_LOOKS.map((look, i) => (
            <img
              key={`bg-int-${look.id}`}
              src={assets[look.interiorKey]}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover bg-transparent transition-opacity duration-500"
              style={{ opacity: lookStates[i].bgOpacity * 0.86 }}
            />
          ))}
        </div>

        {/* LAYER 2: Soft outer vignette + seamless bottom dissolve into the next section */}
        <div
          className="absolute inset-0 pointer-events-none z-[2]"
          style={{
            boxShadow: 'inset 0 0 180px 56px rgba(1, 16, 32, 0.74)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-32 pointer-events-none z-[2]"
          style={{
            background: 'linear-gradient(to bottom, rgba(2, 28, 52, 0) 0%, rgba(2, 33, 61, 0.85) 100%)',
          }}
          aria-hidden="true"
        />

        {/* LAYER 3: Z-sandwich monumental gold numeral drifting behind the transparent woman */}
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-[3]"
          style={{ opacity: runwayUiOpacity }}
          aria-hidden="true"
        >
          <span
            className="font-display font-bold text-gold-gradient opacity-[0.14] leading-none tabular-nums"
            style={{
              fontSize: 'clamp(9rem, 25vw, 24rem)',
              transform: `translate3d(${titleDriftX}px, 0, 0)`,
            }}
          >
            {activeLook ? activeLook.index : '00'}
          </span>
        </div>

        {/* LAYER 4: RAZOR-SHARP MODEL STAGE (real layout height = 0 blur on scroll-up!) */}
        <div
          data-hero-model="true"
          className="absolute left-1/2 z-10 aspect-[660/1638] bg-transparent pointer-events-none select-none"
          style={
            {
              '--mh': `${mobileHeightSvh}svh`,
              '--mt': `${mobileTopSvh}svh`,
              top: `${desktopTopVh}vh`,
              height: `${desktopHeightVh}vh`,
              maxHeight: `${820 * zoomFactor}px`,
              transform: `translate3d(calc(-50% + ${womanXvw}vw + ${womanPointerX}px), ${womanDriftY}px, 0)`,
            } as CSSProperties
          }
        >
          <style>{`
            @media (max-width: 1023px) {
              #hero-runway [data-hero-model="true"] {
                top: var(--mt) !important;
                height: var(--mh) !important;
                max-height: none !important;
                transform: translate3d(-50%, ${womanDriftY * 0.45}px, 0) !important;
              }
            }
          `}</style>

          {/* 00: Crisp base woman PNG from ProTalk Cloud Storage */}
          <img
            src={assets.parallaxModelBase}
            alt="Реалистичная модель в модельной позе в базовом облегающем комплекте без фона"
            referrerPolicy="no-referrer"
            decoding="sync"
            className="absolute inset-0 w-full h-full object-contain bg-transparent z-10"
            style={{
              opacity: baseOpacity,
              filter: 'drop-shadow(0 24px 48px rgba(1, 14, 28, 0.42))',
            }}
          />

          {/* 01..03: Real alpha-transparent dress PNG flying in (right/left/bottom) -> seamless full styled look */}
          {STYLED_LOOKS.map((look, i) => {
            const st = lookStates[i];
            const modelUrl = assets[look.modelKey];
            const dressUrl = assets[look.dressKey];
            return (
              <div key={look.id} className="contents">
                {/* Flying transparent ghost-mannequin dress layer (preloaded for zero flicker) */}
                <img
                  src={dressUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="absolute max-w-none bg-transparent z-[35] pointer-events-none select-none will-change-transform"
                  style={{
                    left: look.dressPlacement.left,
                    top: look.dressPlacement.top,
                    width: look.dressPlacement.width,
                    height: look.dressPlacement.height,
                    opacity: st.dressOpacity,
                    transformOrigin: '50% 48%',
                    transform: `translate3d(${st.tx}px, ${st.ty}px, 0) rotate(${st.rot}deg) scale(${st.sc})`,
                    filter: 'drop-shadow(0 22px 42px rgba(1, 14, 28, 0.52))',
                  }}
                />

                <img
                  src={modelUrl}
                  alt={look.alt}
                  referrerPolicy="no-referrer"
                  decoding="sync"
                  aria-hidden={st.fullOpacity < 0.05}
                  className="absolute inset-0 w-full h-full object-contain bg-transparent z-30"
                  style={{
                    opacity: st.fullOpacity,
                    filter: 'drop-shadow(0 26px 52px rgba(1, 14, 28, 0.48))',
                  }}
                />

                <LookCalloutsDesktop
                  callouts={look.callouts}
                  opacity={st.calloutOpacity}
                  occasion={look.occasion}
                />
              </div>
            );
          })}
        </div>

        {/* LAYER 5a: HERO COPY (compact upper zone on mobile so face sits unobstructed below buttons!) */}
        <div
          className="absolute inset-0 z-40 flex items-start lg:items-center px-[4%] md:px-[6%] pt-[66px] sm:pt-20 lg:pt-0 pointer-events-none"
          style={{
            opacity: heroOpacity,
            transform: `translate3d(0, ${heroShiftY}px, 0)`,
          }}
        >
          <div
            className={`w-full lg:w-[43%] flex flex-col justify-center ${
              heroOpacity > 0.25 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="hidden sm:flex items-center gap-3.5 mb-5">
              {assets.logo && (
                <img
                  src={assets.logo}
                  alt="Логотип Siims"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 object-contain bg-transparent block shrink-0 animate-logo-gold-glow"
                />
              )}
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-gold-gradient">
                  Цифровое ателье · Siims
                </p>
                <p className="text-[14px] text-white break-words">
                  Гардеробная · Бьюти-студия · ИИ-примерка
                </p>
              </div>
            </div>

            <h1 className="font-display font-bold leading-[1.06] tracking-tight text-gold-gradient text-[clamp(1.42rem,3.9vw,3.3rem)] break-words">
              Личный салон стиля с живой ИИ-примеркой
            </h1>

            <p className="mt-2 sm:mt-5 text-[14px] sm:text-[17px] leading-snug sm:leading-relaxed text-white max-w-xl break-words">
              Листайте вниз — модель отдаляется до полного роста, а вместе с платьем
              меняются интерьер, обувь, сумки, украшения и причёска.
            </p>

            <div className="mt-3 sm:mt-7 grid grid-cols-2 sm:flex sm:flex-row gap-2 sm:gap-3">
              {user ? (
                <>
                  <GoldButton variant="solid" onClick={() => onNavigate('studio')} className="px-2 sm:px-6 text-[14px]">
                    <span className="truncate">Примерка</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </GoldButton>
                  <GoldButton variant="gold-outline" onClick={() => onNavigate('wardrobe')} className="px-2 sm:px-6 text-[14px]">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Гардероб</span>
                  </GoldButton>
                </>
              ) : (
                <>
                  <GoldButton variant="solid" onClick={() => openAuth('register')} className="px-2 sm:px-6 text-[14px]">
                    <span className="truncate">Начать</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </GoldButton>
                  <GoldButton variant="white-outline" onClick={() => jumpToProgress(0.32)} className="px-2 sm:px-6 text-[14px]">
                    <span className="truncate">Примерка</span>
                    <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </GoldButton>
                </>
              )}
            </div>

            <div className="hidden sm:flex mt-7 pt-4 border-t border-amber-200/40 flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-white tabular-nums">
              <span>14 референсов в образе</span>
              <span aria-hidden="true">·</span>
              <span>300 ИИрок при регистрации</span>
              <span aria-hidden="true">·</span>
              <span>1 бесплатная генерация в день</span>
            </div>
          </div>
        </div>

        {/* LAYER 5b: RUNWAY INTERFACE (symmetrically centered left flank on desktop; flanking corners + 3-line description below feet on mobile!) */}
        <div
          className={`absolute inset-0 z-40 px-[3%] lg:px-0 flex flex-col justify-between pt-[60px] pb-[70px] lg:py-0 lg:justify-center pointer-events-none ${
            runwayUiOpacity > 0.25 ? '' : 'opacity-0'
          }`}
          style={{
            opacity: runwayUiOpacity,
            transform: `translate3d(0, ${runwayUiShiftY}px, 0)`,
          }}
        >
          {/* Desktop left narrative + tabs symmetrically centered between left edge and model */}
          <div className="hidden lg:flex lg:w-[37.5%] lg:justify-center lg:px-6">
            <div
              className={`flex flex-col gap-4 w-full max-w-[332px] ${
                runwayUiOpacity > 0.25 ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <div>
                <p className="text-[14px] text-amber-200 font-medium tabular-nums">
                  {activeLook ? `Образ ${activeLook.index} / 03 · ${activeLook.occasion}` : 'Модель ИИрка · 00 / 03'}
                </p>
                <h2 className="mt-1.5 font-display text-[25px] xl:text-[29px] font-bold text-gold-gradient leading-tight break-words">
                  {activeLook ? activeLook.title : 'Базовый силуэт'}
                </h2>
                <p className="mt-2 text-[14px] xl:text-[15px] text-white leading-relaxed break-words">
                  {activeLook
                    ? activeLook.description
                    : 'Наша модель ИИрка в базовом комплекте без фона. Листайте вниз — меняются интерьер, платье, обувь, аксессуары, причёска и стрелки-подсказки.'}
                </p>
              </div>

            <div className="flex flex-col border-t border-white/25" role="tablist" aria-label="Этапы примерки">
              {[
                { label: 'База', index: '00', p: 0.13 },
                { label: 'Жаккард', index: '01', p: 0.32 },
                { label: 'Сапфир', index: '02', p: 0.59 },
                { label: 'Вечер', index: '03', p: 0.90 },
              ].map((step, i) => {
                const isActive = i === activeIdx;
                return (
                  <button
                    key={step.index}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => jumpToProgress(step.p)}
                    className={`w-full text-left py-2.5 px-2 border-b transition-colors cursor-pointer flex items-center gap-3 bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${
                      isActive ? 'border-amber-200' : 'border-white/20 hover:border-amber-200/50'
                    }`}
                  >
                    <span
                      className={`font-display text-[14px] font-bold tabular-nums ${
                        isActive ? 'text-gold-gradient' : 'text-white/70'
                      }`}
                    >
                      {step.index}
                    </span>
                    <span
                      className={`text-[15px] font-semibold ${
                        isActive ? 'text-gold-gradient' : 'text-white'
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[14px] text-amber-200 tabular-nums">
              <span>Прогресс примерки</span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="w-full h-[2px] bg-white/20 overflow-hidden -mt-2" aria-hidden="true">
              <div
                className="h-full origin-left"
                style={{
                  background: 'linear-gradient(90deg, #fff4b5 0%, #f6c940 55%, #c98916 100%)',
                  transform: `scaleX(${Math.max(0.05, progress)})`,
                }}
              />
            </div>

            <div className="pt-1">
              <GoldButton variant="solid" onClick={handlePrimaryAction}>
                <span>{user ? 'Примерить на своём фото' : 'Попробовать на себе'}</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </GoldButton>
            </div>
            </div>
          </div>

          {/* Mobile compact top title (cleanly above ИИрка's hair!) */}
          <div className="lg:hidden w-full text-center px-2">
            <p className="text-[14px] text-amber-200 font-medium tabular-nums">
              {activeLook ? `${activeLook.index} / 03 · ${activeLook.occasion}` : '00 / 03 · Модель ИИрка'}
            </p>
            <h2 className="mt-0.5 font-display text-[18px] sm:text-[22px] font-bold text-gold-gradient leading-tight">
              {activeLook ? activeLook.title : 'Живая примерка'}
            </h2>
          </div>

          {/* Mobile flanking outer-corner callouts (never overlap ИИрка!) */}
          {activeCalloutIdx >= 0 && (
            <LookCalloutsMobile
              callouts={STYLED_LOOKS[activeCalloutIdx].callouts}
              opacity={activeCalloutOpacity}
            />
          )}

          {/* Mobile bottom block below ИИрка's feet: full 4-line look description + slim jump buttons */}
          <div
            className={`lg:hidden w-full flex flex-col gap-2 ${
              runwayUiOpacity > 0.25 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <div className="w-full min-h-[88px] px-3 py-2 backdrop-blur-md bg-transparent border border-amber-200/35 rounded-none flex items-center justify-center">
              <p className="text-[14px] text-white leading-[1.32] text-center break-words">
                {activeLook
                  ? activeLook.description
                  : 'Наша модель ИИрка в базовом силуэте. Листайте вниз — меняются интерьер, платье, обувь, украшения и причёска.'}
              </p>
            </div>

            <div className="w-full grid grid-cols-4 gap-1.5">
              {[
                { label: 'База', p: 0.13, idx: 0 },
                { label: 'Жаккард', p: 0.32, idx: 1 },
                { label: 'Сапфир', p: 0.59, idx: 2 },
                { label: 'Вечер', p: 0.90, idx: 3 },
              ].map((item) => {
                const isActive = item.idx === activeIdx;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => jumpToProgress(item.p)}
                    className={`min-h-[38px] px-1 py-1 text-[14px] font-semibold rounded-none cursor-pointer truncate ${
                      isActive ? 'btn-gold-solid' : 'btn-glass-gold-outline text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
