import type { LookCallout } from './parallaxData';

interface LookCalloutsDesktopProps {
  callouts: LookCallout[];
  opacity: number;
  occasion: string;
}

/**
 * Desktop infographic overlay anchored directly inside the model box.
 * Uses non-scaling crisp gold SVG leader lines + circular HTML pin dots
 * pointing cleanly to outer hair, outfit, accessories, and shoes.
 */
export function LookCalloutsDesktop({ callouts, opacity, occasion }: LookCalloutsDesktopProps) {
  if (opacity <= 0.02) return null;

  return (
    <div
      className="hidden lg:block absolute inset-0 pointer-events-none z-40"
      aria-label={`Разбор образа: ${occasion}`}
    >
      <svg
        viewBox="0 0 240 100"
        preserveAspectRatio="none"
        className="absolute inset-y-0 left-0 h-full w-[240%] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={`callout-gold-${occasion.replace(/[^a-zA-Z0-9а-яА-Я]/g, '')}`}
            x1="50"
            y1="0"
            x2="135"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#fff4b5" stopOpacity="1" />
            <stop offset="60%" stopColor="#f6c940" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#d99f24" stopOpacity="0.78" />
          </linearGradient>
        </defs>
        {callouts.map((c, idx) => {
          const itemT = Math.max(0, Math.min(1, (opacity - idx * 0.1) / 0.6));
          const elbowX = 114;
          const endX = 130;
          const endY = c.labelY + 7.5;
          const path = `M ${c.anchorX} ${c.anchorY} L ${elbowX} ${endY} L ${endX} ${endY}`;
          const gradId = `callout-gold-${occasion.replace(/[^a-zA-Z0-9а-яА-Я]/g, '')}`;

          return (
            <path
              key={c.id}
              d={path}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                opacity: itemT,
                transition: 'opacity 180ms ease-out',
              }}
            />
          );
        })}
      </svg>

      {callouts.map((c, idx) => {
        const itemT = Math.max(0, Math.min(1, (opacity - idx * 0.1) / 0.6));
        return (
          <span
            key={`pin-${c.id}`}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{
              left: `${c.anchorX}%`,
              top: `${c.anchorY}%`,
              opacity: itemT,
              transition: 'opacity 180ms ease-out',
            }}
          >
            <span className="absolute w-5 h-5 rounded-full border border-amber-200/75" />
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{
                background: 'linear-gradient(135deg, #fff4b5 0%, #f6c940 60%, #c98916 100%)',
                boxShadow: '0 0 10px rgba(246, 201, 64, 0.85)',
              }}
            />
          </span>
        );
      })}

      {callouts.map((c, idx) => {
        const itemT = Math.max(0, Math.min(1, (opacity - idx * 0.1) / 0.6));
        const shiftX = (1 - itemT) * 18;
        return (
          <div
            key={`card-${c.id}`}
            className="absolute left-[130%] w-[250px] xl:w-[290px] px-3.5 py-2.5 backdrop-blur-md bg-transparent border border-amber-200/55 rounded-none"
            style={{
              top: `${c.labelY}%`,
              opacity: itemT,
              transform: `translate3d(${shiftX}px, 0, 0)`,
              boxShadow: 'inset 2px 0 0 rgba(246, 201, 64, 0.9)',
            }}
          >
            <span
              aria-hidden="true"
              className="absolute -left-[6px] top-[34%] w-2.5 h-2.5 rotate-45 border-l border-b border-amber-200/80 bg-transparent"
            />
            <p className="text-[14px] font-semibold text-gold-gradient leading-tight">
              {c.category} · {c.label}
            </p>
            <p className="mt-1 text-[14px] text-white leading-snug break-words">
              {c.note}
            </p>
          </div>
        );
      })}
    </div>
  );
}

interface LookCalloutsMobileProps {
  callouts: LookCallout[];
  opacity: number;
}

/**
 * Mobile non-overlapping flanking corner callouts:
 * 2 compact cards anchored along the outer left edge + 2 along the outer right edge,
 * leaving the central model silhouette 100% unobstructed from head to shoes!
 */
export function LookCalloutsMobile({ callouts, opacity }: LookCalloutsMobileProps) {
  if (opacity <= 0.15) return null;
  const vis = Math.min(1, (opacity - 0.1) / 0.5);

  return (
    <div
      className="lg:hidden absolute inset-0 pointer-events-none z-40 transition-opacity duration-200"
      style={{ opacity: vis }}
    >
      {callouts.map((c) => {
        const isLeft = c.mobileSide === 'left';
        const isTop = c.mobileRow === 'top';
        return (
          <div
            key={`mc-${c.id}`}
            className={`absolute w-[31%] max-w-[126px] px-2 py-1.5 backdrop-blur-md bg-transparent border border-amber-200/50 rounded-none ${
              isLeft ? 'left-[2.5%] text-left' : 'right-[2.5%] text-right'
            }`}
            style={{
              top: isTop ? '26%' : '54%',
              boxShadow: isLeft
                ? 'inset 2px 0 0 rgba(246, 201, 64, 0.9)'
                : 'inset -2px 0 0 rgba(246, 201, 64, 0.9)',
            }}
          >
            <p className="text-[14px] font-semibold text-gold-gradient leading-tight break-words">
              {c.mobileLabel}
            </p>
            <p className="mt-0.5 text-[14px] text-white/90 leading-tight break-words">
              {c.category}
            </p>
          </div>
        );
      })}
    </div>
  );
}
