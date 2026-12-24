import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { authApi } from '../../services/authApi';
import { useAppModal } from '../../context/AppModalContext';
import { GoldButton } from '../ui/GoldButton';

interface ForgotPasswordFormProps {
  mode: 'forgot' | 'reset';
  resetToken: string;
}

export function ForgotPasswordForm({ mode, resetToken }: ForgotPasswordFormProps) {
  const { setAuthMode } = useAppModal();
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const res = await authApi.forgotPassword(email);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить запрос.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const res = await authApi.resetPassword(resetToken, newPassword);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить пароль.');
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'reset') {
    return (
      <form onSubmit={handleConfirmReset} className="flex flex-col gap-4">
        {error && (
          <div className="gold-border-frame rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="liquid-glass-white rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
            <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
          Новый пароль
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Минимум 6 символов"
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
        </label>

        <GoldButton type="submit" variant="solid" fullWidth disabled={submitting}>
          {submitting ? 'Сохраняем...' : 'Обновить пароль'}
        </GoldButton>

        <button
          type="button"
          onClick={() => setAuthMode('login')}
          className="text-[14px] text-amber-200 underline underline-offset-4 cursor-pointer text-center"
        >
          Вернуться ко входу
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleRequestReset} className="flex flex-col gap-4">
      <p className="text-[15px] text-white leading-relaxed">
        Укажите почту, к которой привязан аккаунт. Мы подготовим ссылку для сброса пароля.
      </p>

      {error && (
        <div className="gold-border-frame rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
          <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="liquid-glass-white rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
          <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
        Электронная почта
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
        />
      </label>

      <GoldButton type="submit" variant="solid" fullWidth disabled={submitting}>
        {submitting ? 'Отправляем...' : 'Отправить ссылку'}
      </GoldButton>

      <button
        type="button"
        onClick={() => setAuthMode('login')}
        className="text-[14px] text-amber-200 underline underline-offset-4 cursor-pointer text-center"
      >
        Вернуться ко входу
      </button>
    </form>
  );
}
