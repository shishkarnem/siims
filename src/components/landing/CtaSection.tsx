import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppModal } from '../../context/AppModalContext';
import type { AppView } from '../../types/studio';
import { GoldButton } from '../ui/GoldButton';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface CtaSectionProps {
  onNavigate: (view: AppView) => void;
}

export function CtaSection({ onNavigate }: CtaSectionProps) {
  const { user } = useAuth();
  const { openAuth, openAssistant } = useAppModal();

  return (
    <section className="w-full px-[3%] md:px-[5%] py-10 sm:py-16">
      <div className="relative gold-border-frame mirror-sheen mirror-sheen-auto rounded-none p-6 sm:p-14 text-center flex flex-col items-center gap-6">
        <span className="mirror-sheen-layer" aria-hidden="true" />
        <RussianOrnamentCorners variant="gold" size="lg" />

        <div className="relative z-10 max-w-2xl">
          <h2 className="font-display text-[23px] sm:text-[34px] font-bold text-gold-gradient leading-tight">
            Начните первую ИИ-примерку сегодня
          </h2>
          <p className="mt-4 text-[16px] text-white leading-relaxed">
            При регистрации начисляем 300 ИИрок. Каждый день в 01:00 МСК обновляются
            1 бесплатная генерация образа и 10 бесплатных загрузок фото и вещей.
          </p>
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row gap-3.5 w-full sm:w-auto justify-center">
          {user ? (
            <>
              <GoldButton variant="solid" onClick={() => onNavigate('studio')}>
                <span>Перейти к примерке</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </GoldButton>
              <GoldButton variant="gold-outline" onClick={openAssistant}>
                <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Открыть ИИ-стилиста</span>
              </GoldButton>
            </>
          ) : (
            <>
              <GoldButton variant="solid" onClick={() => openAuth('register')}>
                <span>Создать аккаунт</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </GoldButton>
              <GoldButton variant="white-outline" onClick={() => openAuth('login')}>
                <span>Войти в кабинет</span>
              </GoldButton>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
