import React from 'react';
import { cn } from '../../utils/helpers';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'gold' | 'white' | 'double';
  sheen?: boolean;
  ornamentSize?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function GlassCard({
  variant = 'gold',
  sheen = true,
  ornamentSize = 'md',
  className,
  children,
  ...props
}: GlassCardProps) {
  const isWhite = variant === 'white';

  return (
    <div
      className={cn(
        'rounded-none p-6 sm:p-7 min-w-0 break-words',
        isWhite ? 'liquid-glass-white' : 'gold-border-frame',
        variant === 'double' && 'double-mirror-frame',
        sheen && 'mirror-sheen',
        className
      )}
      {...props}
    >
      {sheen && <span className="mirror-sheen-layer" aria-hidden="true" />}
      <RussianOrnamentCorners
        variant={isWhite ? 'white' : 'gold'}
        size={ornamentSize}
      />
      {children}
    </div>
  );
}
