import React from 'react';
import { cn } from '../../utils/helpers';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface GoldButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'solid' | 'gold-outline' | 'white-outline';
  fullWidth?: boolean;
  children: React.ReactNode;
}

export function GoldButton({
  variant = 'solid',
  fullWidth = false,
  className,
  type = 'button',
  children,
  ...props
}: GoldButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-none px-5 py-2.5 min-h-[48px] text-[15px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 whitespace-nowrap shrink-0',
        variant === 'solid' && 'btn-gold-solid font-bold',
        variant === 'gold-outline' && 'btn-glass-gold-outline font-semibold mirror-sheen',
        variant === 'white-outline' && 'btn-glass-outline font-semibold mirror-sheen',
        fullWidth && 'w-full whitespace-normal text-center',
        className
      )}
      {...props}
    >
      {variant !== 'solid' && <span className="mirror-sheen-layer" aria-hidden="true" />}
      {variant !== 'solid' && (
        <RussianOrnamentCorners
          variant={variant === 'white-outline' ? 'white' : 'gold'}
          size="xs"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
