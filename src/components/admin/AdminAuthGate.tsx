import { useState } from 'react';
import { AlertCircle, KeyRound, ShieldCheck } from 'lucide-react';
import { adminApi, setAdminToken, type AdminBootstrapStatus } from '../../services/adminApi';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';

interface AdminAuthGateProps {
  status: AdminBootstrapStatus;
  onAuthenticated: () => void;
}

export function AdminAuthGate({ status, onAuthenticated }: AdminAuthGateProps) {
  const isClaimMode = !status.envConfigured && !status.claimed;
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isClaimMode) {
      if (password.length < 8) {
        setError('Придумайте пароль длиной не менее 8 символов.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Пароли не совпадают.');
        return;
      }
    } else if (!password.trim()) {
      setError('Введите пароль администратора.');
      return;
    }

    setBusy(true);
    try {
      const res = isClaimMode ? await adminApi.claim(password) : await adminApi.login(password);
      setAdminToken(res.token);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа в панель управления.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="max-w-lg mx-auto px-4 sm:px-6 pt-12 pb-16">
      <GlassCard variant="gold" ornamentSize="lg" className="p-7 sm:p-9 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-none border border-amber-200 flex items-center justify-center shrink-0">
            {isClaimMode ? (
              <ShieldCheck className="w-6 h-6 text-amber-200" aria-hidden="true" />
            ) : (
              <KeyRound className="w-6 h-6 text-amber-200" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-[22px] sm:text-[24px] font-bold text-gold-gradient leading-tight">
              {isClaimMode ? 'Первая настройка' : 'Системный вход'}
            </h1>
            <p className="text-[14px] text-white break-words">
              Панель управления Siims · /system-admin
            </p>
          </div>
        </div>

        <p className="text-[15px] text-white leading-relaxed">
          {isClaimMode
            ? 'Переменная ADMIN_PASSCODE не задана. Задайте пароль администратора один раз — он надежно сохранится в базе данных в виде хеша scrypt.'
            : 'Введите пароль администратора для доступа к логам бота, промптам, изображениям в ProTalk Storage и списку пользователей.'}
        </p>

        {error && (
          <div className="gold-border-frame rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
            <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-[14px] text-white">
            <span>{isClaimMode ? 'Новый пароль администратора (мин. 8 символов)' : 'Пароль администратора'}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введите пароль..."
              className="min-h-[48px] px-4 rounded-none input-glass text-[15px]"
              autoComplete="current-password"
            />
          </label>

          {isClaimMode && (
            <label className="flex flex-col gap-1.5 text-[14px] text-white">
              <span>Повторите пароль</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Повторите пароль..."
                className="min-h-[48px] px-4 rounded-none input-glass text-[15px]"
                autoComplete="new-password"
              />
            </label>
          )}

          <GoldButton type="submit" variant="solid" fullWidth disabled={busy}>
            <span>{busy ? 'Проверка...' : isClaimMode ? 'Сохранить пароль и войти' : 'Войти в панель'}</span>
          </GoldButton>
        </form>
      </GlassCard>
    </section>
  );
}
