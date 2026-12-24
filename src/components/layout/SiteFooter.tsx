import type { AppView } from '../../types/studio';
import { useAuth } from '../../context/AuthContext';
import { useAssets } from '../../context/AssetsContext';
import { useAppModal } from '../../context/AppModalContext';
import { RussianOrnamentCorners } from './RussianOrnamentFrame';

interface SiteFooterProps {
  onNavigate: (view: AppView) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const { user } = useAuth();
  const { assets } = useAssets();
  const { openAuth } = useAppModal();

  const go = (view: AppView) => {
    if (view !== 'landing' && !user) {
      openAuth('login');
      return;
    }
    onNavigate(view);
  };

  return (
    <footer className="mt-16 md:mt-20 pb-24 md:pb-10 w-full px-[3%] md:px-[5%]">
      <div className="w-full gold-border-frame flat-on-mobile rounded-none p-5 sm:p-8 mirror-sheen">
        <span className="hidden md:block mirror-sheen-layer" aria-hidden="true" />
        <span className="hidden md:block">
          <RussianOrnamentCorners variant="gold" size="lg" />
        </span>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5 min-w-0">
            {assets.logo && (
              <img
                src={assets.logo}
                alt="Siims"
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain bg-transparent shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="font-display text-[19px] font-bold text-gold-gradient">Siims</p>
              <p className="text-[14px] text-white break-words">
                Зеркальное ателье · цифровой гардероб, макияж и прически
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[14px] font-medium text-white">
            <button type="button" onClick={() => go('landing')} className="hover:text-amber-200 cursor-pointer whitespace-nowrap">
              Салон
            </button>
            <button type="button" onClick={() => go('wardrobe')} className="hover:text-amber-200 cursor-pointer whitespace-nowrap">
              Гардероб
            </button>
            <button type="button" onClick={() => go('studio')} className="hover:text-amber-200 cursor-pointer whitespace-nowrap">
              Зеркало примерки
            </button>
            <button type="button" onClick={() => go('profile')} className="hover:text-amber-200 cursor-pointer whitespace-nowrap">
              Личный кабинет
            </button>
          </div>
        </div>
        <div className="relative z-10 mt-6 pt-4 border-t border-amber-200/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[14px] text-white">
          <span>© 2026 Siims</span>
          <span>Зеркало стиля · гардероб, макияж и прически</span>
        </div>
      </div>
    </footer>
  );
}
