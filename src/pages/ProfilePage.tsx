import { useEffect, useState } from 'react';
import { Lock, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAssets } from '../context/AssetsContext';
import { useAppModal } from '../context/AppModalContext';
import { authApi } from '../services/authApi';
import type { PublicProfileSummary } from '../types/auth';
import { formatRussianDate } from '../utils/helpers';
import { ProfileView } from '../components/profile/ProfileView';
import { GlassCard } from '../components/ui/GlassCard';
import { GoldButton } from '../components/ui/GoldButton';

interface ProfilePageProps {
  uidParam?: string;
  wardrobeCount: number;
  looksCount: number;
  onLoggedOut: () => void;
}

export function ProfilePage({ uidParam, wardrobeCount, looksCount, onLoggedOut }: ProfilePageProps) {
  const { user } = useAuth();
  const { assets } = useAssets();
  const { openAuth } = useAppModal();
  const [publicProfile, setPublicProfile] = useState<PublicProfileSummary | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [loadingLookup, setLoadingLookup] = useState(false);

  const isOwnProfile = Boolean(user && (!uidParam || uidParam === user.uid));

  useEffect(() => {
    if (!uidParam || isOwnProfile) {
      setPublicProfile(null);
      setLookupError('');
      return;
    }

    let cancelled = false;
    setLoadingLookup(true);
    setLookupError('');
    authApi
      .getPublicProfile(uidParam)
      .then((res) => {
        if (!cancelled) setPublicProfile(res.profile);
      })
      .catch((err) => {
        if (!cancelled) {
          setPublicProfile(null);
          setLookupError(err instanceof Error ? err.message : 'Профиль не найден.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingLookup(false);
      });

    return () => {
      cancelled = true;
    };
  }, [uidParam, isOwnProfile]);

  if (isOwnProfile) {
    return (
      <ProfileView
        wardrobeCount={wardrobeCount}
        looksCount={looksCount}
        onLoggedOut={onLoggedOut}
      />
    );
  }

  if (uidParam) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 pt-12 pb-16">
        <GlassCard variant="gold" ornamentSize="lg" className="p-8 flex flex-col gap-5 items-center text-center">
          {loadingLookup ? (
            <p className="text-[15px] text-white">Загружаю профиль...</p>
          ) : publicProfile ? (
            <>
              <div className="w-24 h-24 rounded-none border-2 border-amber-200 overflow-hidden bg-transparent flex items-center justify-center">
                {publicProfile.avatarUrl ? (
                  <img
                    src={publicProfile.avatarUrl || assets.casualLook}
                    alt={publicProfile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <UserRound className="w-10 h-10 text-white" aria-hidden="true" />
                )}
              </div>
              <div>
                <h1 className="font-display text-[24px] font-bold text-gold-gradient break-words">
                  {publicProfile.displayName}
                </h1>
                <p className="mt-1 text-[14px] text-amber-200 tabular-nums">
                  UID: {publicProfile.uid}
                </p>
                <p className="mt-1 text-[14px] text-white">
                  Участник Siims с {formatRussianDate(publicProfile.createdAt)}
                </p>
              </div>
            </>
          ) : (
            <>
              <UserRound className="w-10 h-10 text-amber-200" aria-hidden="true" />
              <h1 className="font-display text-[22px] font-bold text-gold-gradient">
                Профиль не найден
              </h1>
              <p className="text-[15px] text-white">
                {lookupError || `Пользователь с UID ${uidParam} пока не зарегистрирован.`}
              </p>
            </>
          )}
        </GlassCard>
      </section>
    );
  }

  return (
    <section className="max-w-xl mx-auto px-4 sm:px-6 pt-12 pb-16">
      <GlassCard variant="gold" ornamentSize="lg" className="text-center flex flex-col items-center gap-4 p-8">
        <Lock className="w-9 h-9 text-amber-200" aria-hidden="true" />
        <h1 className="font-display text-[22px] font-bold text-gold-gradient">
          Личный кабинет
        </h1>
        <p className="text-[15px] text-white leading-relaxed">
          Войдите в свой аккаунт, чтобы получить личный адрес вида /profile{'{UID}'} и управлять гардеробом.
        </p>
        <GoldButton variant="solid" onClick={() => openAuth('login')}>
          Войти в кабинет
        </GoldButton>
      </GlassCard>
    </section>
  );
}
