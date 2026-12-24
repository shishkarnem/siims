import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/helpers';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children,
}: GlassModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-[#01162a]/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'relative z-10 w-full modal-solid-surface rounded-none p-5 sm:p-8 max-h-[88vh] flex flex-col min-w-0 animate-entrance',
          maxWidthClass
        )}
      >
        <RussianOrnamentCorners variant="gold" size="lg" />

        <div className="relative z-10 flex items-start justify-between gap-4 pb-4 border-b border-amber-200/45">
          <div className="min-w-0">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-gold-gradient leading-tight break-words">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1.5 text-[14px] text-white leading-snug break-words">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="min-h-[44px] min-w-[44px] rounded-none btn-glass-gold-outline flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5 text-white" aria-hidden="true" />
          </button>
        </div>

        <div className="relative z-10 pt-5 overflow-y-auto min-w-0 text-[15px] text-white pr-1">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
