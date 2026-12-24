import { useId } from 'react';

interface GoldFabricWavesProps {
  variant?: 'hero-to-halls' | 'halls-to-cta';
}

/**
 * Flowing animated SVG golden silk ribbons bridging landing sections smoothly
 * so section backgrounds melt seamlessly with zero hard horizontal cutoffs.
 */
export function GoldFabricWaves({ variant = 'hero-to-halls' }: GoldFabricWavesProps) {
  const uid = useId().replace(/:/g, '');
  const gradA = `silk-gold-a-${uid}`;
  const gradB = `silk-gold-b-${uid}`;
  const fadeBg = `section-fade-${uid}`;

  const isTopBridge = variant === 'hero-to-halls';

  return (
    <div
      aria-hidden="true"
      className={`relative w-full pointer-events-none select-none overflow-hidden ${
        isTopBridge ? '-mt-24 h-36 sm:h-44 z-20' : '-my-6 h-24 sm:h-32 z-10'
      }`}
    >
      {/* Smooth vertical atmospheric blend connecting adjacent sections without hard edge */}
      {isTopBridge && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(1, 14, 30, 0) 0%, rgba(2, 26, 48, 0.72) 48%, rgba(3, 46, 82, 0.45) 78%, rgba(3, 53, 93, 0) 100%)',
          }}
        />
      )}

      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradA} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#c98916" stopOpacity="0" />
            <stop offset="22%" stopColor="#f6c940" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#fff4b5" stopOpacity="0.92" />
            <stop offset="76%" stopColor="#e2a628" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#c98916" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={gradB} x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#f6c940" stopOpacity="0" />
            <stop offset="30%" stopColor="#fff4b5" stopOpacity="0.65" />
            <stop offset="56%" stopColor="#f4c43a" stopOpacity="0.28" />
            <stop offset="82%" stopColor="#c98916" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff4b5" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={fadeBg} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f6c940" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#f4c43a" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#f6c940" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Translucent golden silk veil ribbon */}
        <path
          className="gold-fabric-wave-a"
          d="M -60 112 C 180 42, 420 172, 720 104 C 1020 36, 1260 164, 1500 94 L 1500 132 C 1260 190, 1020 68, 720 134 C 420 198, 180 76, -60 144 Z"
          fill={`url(#${fadeBg})`}
        />

        {/* Crisp luminous silk thread wave 1 */}
        <path
          className="gold-fabric-wave-a"
          d="M -60 112 C 180 42, 420 172, 720 104 C 1020 36, 1260 164, 1500 94"
          fill="none"
          stroke={`url(#${gradA})`}
          strokeWidth="2.1"
          vectorEffect="non-scaling-stroke"
        />

        {/* Counter-drifting shimmering silk thread wave 2 */}
        <path
          className="gold-fabric-wave-b"
          d="M -60 92 C 240 162, 520 30, 780 112 C 1040 186, 1260 44, 1500 120"
          fill="none"
          stroke={`url(#${gradB})`}
          strokeWidth="1.4"
          vectorEffect="non-scaling-stroke"
        />

        {/* Delicate fine echo thread 3 */}
        <path
          className="gold-fabric-wave-c"
          d="M -60 128 C 210 66, 480 180, 760 118 C 1060 56, 1280 156, 1500 108"
          fill="none"
          stroke={`url(#${gradA})`}
          strokeWidth="0.9"
          opacity="0.65"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
