import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AppView } from '../../types/studio';
import { useAuth } from '../../context/AuthContext';
import { useAssets } from '../../context/AssetsContext';
import { useAppModal } from '../../context/AppModalContext';
import { GoldButton } from '../ui/GoldButton';
import { RussianOrnamentCorners } from './RussianOrnamentFrame';
import { cn } from '../../utils/helpers';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

export function TopBar({ currentView, onNavigate }: TopBarProps) {
  const { user } = useAuth();
  const { assets } = useAssets();
  const { openAuth, openAssistant } = useAppModal();

  const handleNavClick = (target: AppView) => {
    if (target !== 'landing' && !user) {
      openAuth('login');
      return;
    }
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-30 nav-blur-bar backdrop-blur-md w-full overflow-hidden">
      <div className="relative w-full">
        <RussianOrnamentCorners variant="gold" size="sm" />
        <div className="relative z-10 w-full px-[3.5%] md:px-[5%] h-[58px] sm:h-[72px] flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="relative flex items-center gap-3 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 bg-transparent mirror-sheen mirror-sheen-auto pr-2 py-1"
        >
          <span className="mirror-sheen-layer" aria-hidden="true" />
          {assets.logo && (
            <img
              src={assets.logo}
              alt="Siims"
              referrerPolicy="no-referrer"
              className="relative z-10 w-9 h-9 sm:w-11 sm:h-11 object-contain bg-transparent block animate-logo-gold-glow"
            />
          )}
          <span className="relative z-10 font-display text-[19px] sm:text-[22px] font-bold tracking-tight text-gold-gradient whitespace-nowrap">
            Siims
          </span>
        </button>

        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center gap-8 text-[15px] font-medium text-white"
        >
          {(
            [
              { id: 'landing', label: 'Салон' },
              { id: 'wardrobe', label: 'Гардероб' },
              { id: 'studio', label: 'Зеркало примерки' },
              { id: 'profile', label: 'Кабинет' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={cn(
                'whitespace-nowrap shrink-0 cursor-pointer pb-1 transition-all border-b-2 text-[15px]',
                currentView === item.id
                  ? 'border-amber-200 text-gold-gradient font-semibold'
                  : 'border-transparent text-white hover:border-amber-200/70'
              )}
            >
              {item.label}
            </button>
          ))}
          {user?.role === 'super_admin' && (
            <Link
              to="/system-admin"
              className="whitespace-nowrap shrink-0 pb-1 border-b-2 border-transparent text-amber-200 hover:border-amber-200 font-semibold text-[15px]"
            >
              Админ
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {user && (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              title="Баланс ИИрок и реферальная программа"
              className="min-h-[40px] px-3 rounded-none btn-glass-gold-outline text-[14px] font-semibold text-amber-200 tabular-nums cursor-pointer whitespace-nowrap"
            >
              {user.balanceIirki ?? 0} ИИрок
            </button>
          )}
          <div className="hidden md:flex">
            {user ? (
              <GoldButton variant="gold-outline" onClick={openAssistant}>
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ИИ-стилист</span>
              </GoldButton>
            ) : (
              <GoldButton variant="solid" onClick={() => openAuth('register')}>
                <span>Войти в салон</span>
              </GoldButton>
            )}
          </div>
        </div>
        </div>
      </div>
    </header>
  );
}
