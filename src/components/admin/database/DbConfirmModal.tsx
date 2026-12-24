import { AlertCircle } from 'lucide-react';
import { GlassModal } from '../../ui/GlassModal';
import { GoldButton } from '../../ui/GoldButton';

interface DbConfirmModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function DbConfirmModal({
  open,
  title,
  subtitle,
  description,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  busy = false,
  error = '',
  onConfirm,
  onClose,
}: DbConfirmModalProps) {
  return (
    <GlassModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      subtitle={subtitle}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-5">
        <p className="text-[15px] text-white leading-relaxed break-words">
          {description}
        </p>

        {error && (
          <div className="border border-amber-200/80 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">{error}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2 border-t border-white/25">
          <GoldButton variant="white-outline" onClick={onClose} disabled={busy}>
            <span>{cancelLabel}</span>
          </GoldButton>
          <GoldButton variant="solid" onClick={onConfirm} disabled={busy}>
            <span>{busy ? 'Выполняем...' : confirmLabel}</span>
          </GoldButton>
        </div>
      </div>
    </GlassModal>
  );
}
