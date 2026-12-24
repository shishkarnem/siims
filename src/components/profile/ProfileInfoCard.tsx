import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Copy, LogOut, Shield, Upload, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAssets } from '../../context/AssetsContext';
import { useResetCountdown } from '../../hooks/useResetCountdown';
import { getRoleLabel } from '../../types/auth';
import { formatRussianDate, readFileAsDataUrl } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';

interface ProfileInfoCardProps {
  wardrobeCount: number;
  looksCount: number;
  onOpenSecurity: () => void;
  onLogout: () => void;
}

export function ProfileInfoCard({
  wardrobeCount,
  looksCount,
  onOpenSecurity,
  onLogout,
}: ProfileInfoCardProps) {
  const { user, dailyUsage, updateProfile } = useAuth();
  const { assets } = useAssets();
  const resetCountdown = useResetCountdown(dailyUsage?.nextResetAt);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  if (!user) return null;

  const profilePath = `/profile${user.uid}`;
  const isSuperAdmin = user.role === 'super_admin';
  const avatarSrc = user.avatarUrl || assets.casualLook;

  const handleCopyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${profilePath}`);
      setNotice('Ссылка на профиль скопирована.');
      setError('');
    } catch {
      setNotice(`Адрес профиля: ${profilePath}`);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await updateProfile({ displayName: displayName.trim() });
      setNotice('Профиль сохранен.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить профиль.');
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await updateProfile({ avatarUrl: dataUrl });
      setNotice('Фото профиля обновлено.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить фото.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard variant="gold" className="flat-on-mobile flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-20 h-20 rounded-none border-2 border-white shrink-0 overflow-hidden bg-transparent flex items-center justify-center">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={user.displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <UserRound className="w-9 h-9 text-amber-200" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[21px] font-bold text-gold-gradient break-words">
            {user.displayName}
          </h2>
          <p className="text-[14px] text-amber-200 font-semibold mt-0.5">
            Роль: {getRoleLabel(user.role)} · UID: {user.uid}
          </p>
          <p className="text-[15px] text-white break-all">{user.email}</p>
          <p className="mt-0.5 text-[14px] text-white tabular-nums">
            Вещей: {wardrobeCount} · Образов: {looksCount} · С {formatRussianDate(user.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="border border-amber-200/80 p-3 text-center">
          <p className="font-display text-[22px] font-bold text-gold-gradient tabular-nums">
            {user.balanceIirki ?? 0}
          </p>
          <p className="text-[14px] text-white">Баланс ИИрок</p>
        </div>
        <div className="border border-white/50 p-3 text-center">
          <p className="font-display text-[22px] font-bold text-white tabular-nums">
            {dailyUsage ? `${dailyUsage.freeGenerationsLeft}/${dailyUsage.freeGenerationsLimit}` : '1/1'}
          </p>
          <p className="text-[14px] text-white">Беспл. генерации</p>
        </div>
        <div className="border border-white/50 p-3 text-center">
          <p className="font-display text-[22px] font-bold text-white tabular-nums">
            {dailyUsage ? `${dailyUsage.freeRecognitionsLeft}/${dailyUsage.freeRecognitionsLimit}` : '10/10'}
          </p>
          <p className="text-[14px] text-white">Беспл. загрузки</p>
        </div>
      </div>

      <p className="text-[14px] text-white/90 text-center tabular-nums">
        Обновление бесплатных лимитов ежедневно в 01:00 МСК · осталось: <strong className="text-amber-200">{resetCountdown}</strong>
      </p>

      {isSuperAdmin && (
        <Link
          to="/system-admin"
          className="min-h-[46px] px-5 rounded-none btn-gold-solid text-[15px] font-bold flex items-center justify-center gap-2"
        >
          <Shield className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Открыть системную панель (/system-admin)</span>
        </Link>
      )}

      <div className="border border-white/50 rounded-none p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-transparent">
        <div className="min-w-0">
          <p className="text-[14px] text-amber-200">Личная ссылка на профиль</p>
          <p className="text-[14px] text-white break-all">{profilePath}</p>
        </div>
        <GoldButton variant="gold-outline" onClick={() => void handleCopyProfileLink()}>
          <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Копировать</span>
        </GoldButton>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => void handleAvatarUpload(e)}
        className="hidden"
      />

      <GoldButton variant="white-outline" onClick={() => fileRef.current?.click()} disabled={busy}>
        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Сменить фото профиля</span>
      </GoldButton>

      {error && (
        <div className="border border-amber-200/80 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
          <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="border border-white/70 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
          <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Ваше имя"
          className="flex-1 min-h-[48px] px-4 rounded-none input-glass text-[15px]"
        />
        <GoldButton type="submit" variant="solid" disabled={busy}>
          Сохранить имя
        </GoldButton>
      </form>

      <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-white/35">
        <GoldButton variant="gold-outline" onClick={onOpenSecurity} className="flex-1">
          Сменить пароль
        </GoldButton>
        <GoldButton variant="white-outline" onClick={onLogout} className="flex-1">
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Выйти</span>
        </GoldButton>
      </div>
    </GlassCard>
  );
}
