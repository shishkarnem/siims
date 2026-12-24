import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../utils/helpers';

export interface DropdownOption {
  value: string;
  label: string;
}

interface GlassDropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function GlassDropdown({
  label,
  value,
  options,
  onChange,
  className,
}: GlassDropdownProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [coords, setCoords] = useState<MenuCoords>({
    top: 0,
    left: 0,
    width: 240,
    maxHeight: 320,
  });

  const activeOption = options.find((opt) => opt.value === value) ?? options[0];

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 8;
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const width = Math.min(Math.max(rect.width, 220), vw - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, vw - width - margin));

    const spaceBelow = vh - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;

    if (spaceBelow >= 180 || spaceBelow >= spaceAbove) {
      setCoords({
        top: rect.bottom + gap,
        left,
        width,
        maxHeight: Math.min(360, Math.max(120, spaceBelow)),
      });
    } else {
      const maxHeight = Math.min(360, Math.max(120, spaceAbove));
      setCoords({
        top: Math.max(margin, rect.top - gap - maxHeight),
        left,
        width,
        maxHeight,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleMove = () => updatePosition();

    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleMove);
    window.addEventListener('scroll', handleMove, true);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleMove);
      window.removeEventListener('scroll', handleMove, true);
    };
  }, [open, updatePosition]);

  return (
    <div className={cn('min-w-0 w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className="w-full min-h-[48px] px-4 py-2.5 rounded-none input-glass flex items-center justify-between gap-3 text-left text-[15px] font-medium text-white cursor-pointer transition-colors hover:border-amber-200"
      >
        <span className="truncate">{activeOption?.label ?? label}</span>
        <ChevronDown
          className={cn(
            'w-5 h-5 shrink-0 text-amber-200 transition-transform duration-200',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[9990] bg-transparent"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              role="listbox"
              aria-label={label}
              style={{
                position: 'fixed',
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                width: `${coords.width}px`,
                maxHeight: `${coords.maxHeight}px`,
              }}
              className="z-[9995] bg-transparent p-0 flex flex-col gap-1.5 overflow-y-auto pr-1 animate-entrance"
            >
              {options.map((opt) => {
                const selected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      'w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[15px] font-semibold cursor-pointer shrink-0',
                      selected ? 'dropdown-item-active' : 'dropdown-item-surface'
                    )}
                  >
                    <span className="break-words">{opt.label}</span>
                    {selected && (
                      <Check className="w-5 h-5 shrink-0 text-amber-200" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
