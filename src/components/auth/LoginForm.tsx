import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppModal } from '../../context/AppModalContext';
import { GoldButton } from '../ui/GoldButton';

interface LoginFormProps {
  onSuccess: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { login, loading } = useAuth();
  const { setAuthMode } = useAppModal();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось войти.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="gold-border-frame rounded-none p-3.5 flex items-start gap-2.5 text-[14px] text-white">
          <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="break-words">{error}</span>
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

      <label className="flex flex-col gap-1.5 text-[14px] font-medium text-white">
        Пароль
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Введите пароль"
          className="w-full min-h-[46px] px-4 rounded-none input-glass text-[15px]"
        />
      </label>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setAuthMode('forgot')}
          className="text-[14px] text-amber-200 underline underline-offset-4 hover:text-white cursor-pointer"
        >
          Забыли пароль?
        </button>
      </div>

      <GoldButton type="submit" variant="solid" fullWidth disabled={loading}>
        {loading ? 'Входим...' : 'Войти в кабинет'}
      </GoldButton>

      <div className="pt-2 text-center text-[14px] text-white">
        <span>Впервые в Siims? </span>
        <button
          type="button"
          onClick={() => setAuthMode('register')}
          className="font-semibold text-amber-200 underline underline-offset-4 cursor-pointer"
        >
          Создать аккаунт
        </button>
      </div>
    </form>
  );
}
