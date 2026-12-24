import { Home, Shirt, Sparkles, UserRound, Wand2 } from 'lucide-react';
import type { AppView } from '../../types/studio';
import { useAuth } from '../../context/AuthContext';
import { useAssets } from '../../context/AssetsContext';
import { useAppModal } from '../../context/AppModalContext';
import { RussianOrnamentCorners } from './RussianOrnamentFrame';
import { cn } from '../../utils/helpers';

interface MobileBottomNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

export function MobileBottomNav({ currentView, onNavigate }: MobileBottomNavProps) {
  const { user } = useAuth();
  const { assets } = useAssets();
  const { openAuth, openAssistant } = useAppModal();

  const items = [
    {
      id: 'assistant',
      label: 'ИИ-стилист',
      icon: Sparkles,
      active: false,
      isAssistant: true,
      onClick: () => openAssistant(),
    },
    {
      id: 'landing',
      label: 'Главная',
      icon: Home,
      active: currentView === 'landing',
      isAssistant: false,
      onClick: () => onNavigate('landing'),
    },
    {
      id: 'wardrobe',
      label: 'Гардероб',
      icon: Shirt,
      active: currentView === 'wardrobe',
      isAssistant: false,
      onClick: () => (user ? onNavigate('wardrobe') : openAuth('login')),
    },
    {
      id: 'studio',
      label: 'Примерочная',
      icon: Wand2,
      active: currentView === 'studio',
      isAssistant: false,
      onClick: () => (user ? onNavigate('studio') : openAuth('login')),
    },
    {
      id: 'profile',
      label: 'Кабинет',
      icon: UserRound,
      active: currentView === 'profile',
      isAssistant: false,
      onClick: () => (user ? onNavigate('profile') : openAuth('login')),
    },
  ];

  return (
    <nav
      aria-label="Нижнее мобильное меню"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bottom-nav-blur h-[62px] px-[3%] flex items-center justify-between bg-transparent border-0"
    >
      {items.map((item) => {
        if (item.isAssistant) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              title={item.label}
              className="relative w-[48px] h-[48px] p-1.5 rounded-none bg-transparent backdrop-blur-md border border-amber-200/85 mirror-sheen mirror-sheen-auto animate-assistant-glow flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
            >
              <span className="mirror-sheen-layer" aria-hidden="true" />
              <RussianOrnamentCorners variant="gold" size="xs" />
              {assets.logo ? (
                <img
                  src={assets.logo}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-contain bg-transparent block pointer-events-none animate-logo-gold-glow"
                />
              ) : (
                <Sparkles className="relative z-10 w-5 h-5 text-amber-200 animate-logo-gold-glow" aria-hidden="true" />
              )}
            </button>
          );
        }

        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            aria-label={item.label}
            title={item.label}
            className={cn(
              'relative min-h-[44px] min-w-[44px] rounded-none flex items-center justify-center cursor-pointer transition-transform active:scale-95 bg-transparent backdrop-blur-md',
              item.active ? 'btn-glass-gold-outline' : 'btn-glass-outline border-white/60'
            )}
          >
            {item.active && <RussianOrnamentCorners variant="gold" size="xs" />}
            <Icon
              className={cn('w-5 h-5 relative z-10', item.active ? 'text-amber-200' : 'text-white')}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </nav>
  );
}
