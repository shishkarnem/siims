import { useId } from 'react';
import { cn } from '../../utils/helpers';

interface RussianCornerProps {
  className?: string;
  sizeClass: string;
  variant: 'gold' | 'white';
  gradId: string;
}

function CornerSvg({ className, sizeClass, variant, gradId }: RussianCornerProps) {
  const stroke = variant === 'gold' ? `url(#${gradId})` : '#FFFFFF';
  const fill = variant === 'gold' ? `url(#${gradId})` : '#FFFFFF';

  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={cn('pointer-events-none select-none', sizeClass, className)}
    >
      {/* Golden hairline frame rails joining the corner */}
      <path d="M 3 88 L 3 22 Q 3 3 22 3 L 88 3" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />

      {/* Central Russian embroidery fan / acanthus crest at vertex */}
      <path
        d="M 8 8 C 10 22, 16 30, 26 33 C 18 23, 17 16, 20 8 C 15 11, 11 10, 8 8 Z"
        fill={fill}
        opacity="0.96"
      />
      <path
        d="M 8 8 C 22 10, 30 16, 33 26 C 23 18, 16 17, 8 20 C 11 15, 10 11, 8 8 Z"
        fill={fill}
        opacity="0.96"
      />
      {/* Diagonal central flame petal */}
      <path
        d="M 5 5 C 14 14, 24 21, 31 31 C 21 24, 14 14, 5 5 Z"
        stroke={stroke}
        strokeWidth="1.4"
        fill={fill}
      />

      {/* Sweeping stylized embroidered leaves along top rail */}
      <path
        d="M 22 6 C 32 3, 41 6, 48 13 C 39 11, 31 12, 24 15 Z"
        fill={fill}
        opacity="0.94"
      />
      <path
        d="M 48 10 C 57 4, 68 5, 76 11 C 67 11, 58 14, 50 15 Z"
        fill={fill}
        opacity="0.88"
      />
      {/* Delicate embroidered tendril & golden bud */}
      <path
        d="M 35 16 C 41 26, 51 26, 54 19 C 56 15, 51 12, 48 15"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="59" cy="18" r="2.2" fill={fill} />
      <circle cx="79" cy="8" r="1.8" fill={fill} />

      {/* Sweeping stylized embroidered leaves along left rail */}
      <path
        d="M 6 22 C 3 32, 6 41, 13 48 C 11 39, 12 31, 15 24 Z"
        fill={fill}
        opacity="0.94"
      />
      <path
        d="M 10 48 C 4 57, 5 68, 11 76 C 11 67, 14 58, 15 50 Z"
        fill={fill}
        opacity="0.88"
      />
      <path
        d="M 16 35 C 26 41, 26 51, 19 54 C 15 56, 12 51, 15 48"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="18" cy="59" r="2.2" fill={fill} />
      <circle cx="8" cy="79" r="1.8" fill={fill} />

      {/* Inner stitched floral diamond accent */}
      <path
        d="M 27 27 L 33 23 L 36 29 L 29 33 Z"
        fill={fill}
        opacity="0.85"
      />
    </svg>
  );
}

interface RussianOrnamentCornersProps {
  variant?: 'gold' | 'white';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function RussianOrnamentCorners({
  variant = 'gold',
  size = 'md',
}: RussianOrnamentCornersProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `ru-gold-${uid}`;

  const sizeClass =
    size === 'lg'
      ? 'w-14 h-14 sm:w-[74px] sm:h-[74px]'
      : size === 'md'
        ? 'w-11 h-11 sm:w-[54px] sm:h-[54px]'
        : size === 'sm'
          ? 'w-8 h-8 sm:w-9 sm:h-9'
          : 'w-5 h-5';

  return (
    <span className="ru-ornament-wrap pointer-events-none select-none" aria-hidden="true">
      {/* Shared gradient definition */}
      <svg width="0" height="0" className="absolute overflow-hidden" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF5B8" />
            <stop offset="32%" stopColor="#F4C43A" />
            <stop offset="62%" stopColor="#B8790E" />
            <stop offset="86%" stopColor="#FFE17D" />
            <stop offset="100%" stopColor="#D6981F" />
          </linearGradient>
        </defs>
      </svg>

      <CornerSvg
        variant={variant}
        gradId={gradId}
        sizeClass={sizeClass}
        className="absolute -top-[1px] -left-[1px] z-20"
      />
      <CornerSvg
        variant={variant}
        gradId={gradId}
        sizeClass={sizeClass}
        className="absolute -top-[1px] -right-[1px] -scale-x-100 z-20"
      />
      <CornerSvg
        variant={variant}
        gradId={gradId}
        sizeClass={sizeClass}
        className="absolute -bottom-[1px] -left-[1px] -scale-y-100 z-20"
      />
      <CornerSvg
        variant={variant}
        gradId={gradId}
        sizeClass={sizeClass}
        className="absolute -bottom-[1px] -right-[1px] -scale-x-100 -scale-y-100 z-20"
      />
    </span>
  );
}
