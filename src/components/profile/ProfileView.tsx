import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import type { EconomyOverview } from '../../types/auth';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';
import { ProfileInfoCard } from './ProfileInfoCard';
import { ReferralSection } from './ReferralSection';
import { TransactionsSection } from './TransactionsSection';
import { SecurityModal } from './SecurityModal';
import { UserGallerySection } from './gallery/UserGallerySection';

type ProfileTab = 'overview' | 'gallery';

const PROFILE_TABS: Array<{ value: ProfileTab; label: string }> = [
  { value: 'overview', label: 'Профиль и операции' },
  { value: 'gallery', label: 'Моя галерея' },
];

interface ProfileViewProps {
  wardrobeCount: number;
  looksCount: number;
  onLoggedOut: () => void;
}

const EMPTY_ECONOMY: EconomyOverview = {
  balanceIirki: 0,
  dailyUsage: {
    usageDate: '',
    freeGenerationsUsed: 0,
    freeGenerationsLimit: 1,
    freeGenerationsLeft: 1,
    freeRecognitionsUsed: 0,
    freeRecognitionsLimit: 10,
    freeRecognitionsLeft: 10,
  },
  transactions: [],
  referrals: {
    referrer: null,
    invited: [],
    totalEarned: 0,
  },
};

export function ProfileView({ wardrobeCount, looksCount, onLoggedOut }: ProfileViewProps) {
  const { user, logout, syncEconomy } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [securityOpen, setSecurityOpen] = useState(false);
  const [economy, setEconomy] = useState<EconomyOverview>(EMPTY_ECONOMY);
  const [loadingEconomy, setLoadingEconomy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingEconomy(true);
    authApi
      .getEconomy()
      .then((res) => {
        if (!active) return;
        setEconomy(res);
        syncEconomy(res.balanceIirki, res.dailyUsage);
      })
      .catch(() => {
        // Keep current balance display
      })
      .finally(() => {
        if (active) setLoadingEconomy(false);
      });
    return () => {
      active = false;
    };
  }, [user, syncEconomy]);

  return (
    <section className="w-full px-[3%] md:px-[5%] pt-4 md:pt-6 pb-10 flex flex-col gap-5 md:gap-6">
      <GlassCard variant="gold" ornamentSize="lg" className="flat-on-mobile max-md:p-4">
        <h1 className="font-display text-[22px] sm:text-[30px] font-bold text-gold-gradient leading-tight">
          Личный кабинет
        </h1>
        <p className="mt-1.5 text-[15px] text-white">
          Управление профилем, балансом ИИрок, реферальной программой и историей операций
        </p>
      </GlassCard>

      <div className="hidden md:flex flex-wrap gap-3">
        {PROFILE_TABS.map((tab) => (
          <GoldButton
            key={tab.value}
            variant={activeTab === tab.value ? 'solid' : 'white-outline'}
            onClick={() => setActiveTab(tab.value)}
          >
            <span>{tab.label}</span>
          </GoldButton>
        ))}
      </div>

      <div className="md:hidden">
        <GlassDropdown
          label="Раздел кабинета"
          value={activeTab}
          options={PROFILE_TABS}
          onChange={(val) => setActiveTab(val as ProfileTab)}
        />
      </div>

      {activeTab === 'gallery' ? (
        <UserGallerySection />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 md:gap-6 items-start">
          <div className="xl:col-span-6 flex flex-col gap-5">
            <ProfileInfoCard
              wardrobeCount={wardrobeCount}
              looksCount={looksCount}
              onOpenSecurity={() => setSecurityOpen(true)}
              onLogout={() => {
                logout();
                onLoggedOut();
              }}
            />
            {user && <ReferralSection uid={user.uid} referrals={economy.referrals} />}
          </div>

          <div className="xl:col-span-6">
            {loadingEconomy && economy.transactions.length === 0 ? (
              <GlassCard variant="white" className="p-6 text-center text-[15px] text-white">
                Загружаем историю операций...
              </GlassCard>
            ) : (
              <TransactionsSection transactions={economy.transactions} />
            )}
          </div>
        </div>
      )}

      <SecurityModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
    </section>
  );
}
