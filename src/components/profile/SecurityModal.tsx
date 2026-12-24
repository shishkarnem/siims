import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { authApi } from '../../services/authApi';
import { GlassModal } from '../ui/GlassModal';
import { GoldButton } from '../ui/GoldButton';

interface SecurityModalProps {
  open: boolean;
  onClose: () => void;
}

export function SecurityModal({ open, onClose }: SecurityModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      setNotice(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сменить пароль.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassModal open={open} onClose={onClose} title="Смена пароля" maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="gold-border-frame rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="liquid-glass-white rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
            <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Текущий пароль
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Новый пароль
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>

        <GoldButton type="submit" variant="solid" fullWidth disabled={busy}>
          {busy ? 'Обновляем...' : 'Обновить пароль'}
        </GoldButton>
      </form>
    </GlassModal>
  );
}
