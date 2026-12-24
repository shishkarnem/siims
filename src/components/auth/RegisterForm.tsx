import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth, getSavedReferralUid } from '../../context/AuthContext';
import { useAppModal } from '../../context/AppModalContext';
import { GoldButton } from '../ui/GoldButton';

interface RegisterFormProps {
  onSuccess: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const { register, loading } = useAuth();
  const { setAuthMode } = useAppModal();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const refUid = getSavedReferralUid();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов.');
      return;
    }
    try {
      await register(displayName, email, password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать аккаунт.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="border border-amber-200/60 rounded-none p-3 text-[14px] text-white">
        При регистрации начисляем <strong className="text-amber-200">+300 ИИрок</strong> на счет.
        {refUid && (
          <span className="block mt-1 text-amber-200">
            Вы перешли по приглашению (UID: {refUid}).
          </span>
        )}
      </div>

      {error && (
        <div className="gold-border-frame rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
          <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="break-words">{error}</span>
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
        Ваше имя
        <input
          type="text"
          required
          maxLength={60}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Например, Анна"
          className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
        />
      </label>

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

      <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
        Пароль (не менее 6 символов)
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Придумайте пароль"
          className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
        />
      </label>

      <GoldButton type="submit" variant="solid" fullWidth disabled={loading}>
        {loading ? 'Создаем кабинет...' : 'Зарегистрироваться'}
      </GoldButton>

      <div className="pt-2 text-center text-[14px] text-white">
        <span>Уже зарегистрированы? </span>
        <button
          type="button"
          onClick={() => setAuthMode('login')}
          className="font-semibold text-amber-200 underline underline-offset-4 cursor-pointer"
        >
          Войти
        </button>
      </div>
    </form>
  );
}
