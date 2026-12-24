import { useEffect } from 'react';
import { X } from 'lucide-react';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface StepPreviewModalProps {
  imageUrl: string | null;
  title: string;
  caption: string;
  onClose: () => void;
}

/**
 * Centered opaque deep-sapphire preview modal (no transparent background per project rules).
 */
export function StepPreviewModal({ imageUrl, title, caption, onClose }: StepPreviewModalProps) {
  useEffect(() => {
    if (!imageUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-[#011326]/85"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#021d38] border border-amber-200/75 rounded-none p-4 sm:p-6 shadow-[0_32px_90px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <RussianOrnamentCorners variant="gold" size="sm" />

        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="min-w-0">
            <h3 className="font-display text-[19px] sm:text-[22px] font-bold text-gold-gradient leading-tight">
              {title}
            </h3>
            <p className="mt-1 text-[14px] text-white/95 leading-snug">{caption}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть просмотр"
            className="w-10 h-10 shrink-0 flex items-center justify-center border border-amber-200/60 text-white hover:border-amber-200 rounded-none cursor-pointer bg-transparent"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative w-full aspect-[4/3] overflow-hidden border border-white/25 rounded-none bg-[#011528]">
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
          />
        </div>
      </div>
    </div>
  );
}
