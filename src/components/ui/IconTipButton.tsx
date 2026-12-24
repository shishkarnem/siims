import React from 'react';
import { cn } from '../../utils/helpers';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface IconTipButtonProps {
  label: string;
  active?: boolean;
  variant?: 'gold' | 'white';
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}

export function IconTipButton({
  label,
  active = false,
  variant = 'white',
  onClick,
  children,
  className,
}: IconTipButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'relative min-h-[44px] min-w-[44px] rounded-none flex items-center justify-center cursor-pointer transition-transform active:scale-95',
        active || variant === 'gold' ? 'btn-glass-gold-outline' : 'btn-glass-outline',
        className
      )}
    >
      <RussianOrnamentCorners variant={active || variant === 'gold' ? 'gold' : 'white'} size="xs" />
      <span className="relative z-10">{children}</span>
    </button>
  );
}
