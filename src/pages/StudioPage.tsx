import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppModal } from '../context/AppModalContext';
import type { CreateWardrobePayload, WardrobeItem } from '../types/wardrobe';
import type { GeneratedLook } from '../types/studio';
import type { GenerateLookInput } from '../hooks/useStudio';
import { StudioView } from '../components/studio/StudioView';
import { GlassCard } from '../components/ui/GlassCard';
import { GoldButton } from '../components/ui/GoldButton';

interface StudioPageProps {
  items: WardrobeItem[];
  looks: GeneratedLook[];
  generating: boolean;
  error: string;
  onAddPortrait: (payload: CreateWardrobePayload) => Promise<WardrobeItem>;
  onGenerate: (payload: GenerateLookInput) => Promise<GeneratedLook>;
  onDeleteLook: (id: string) => Promise<void>;
}

export function StudioPage(props: StudioPageProps) {
  const { user } = useAuth();
  const { openAuth } = useAppModal();

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 pt-12 pb-16">
        <GlassCard variant="gold" ornamentSize="lg" className="text-center flex flex-col items-center gap-4 p-8">
          <Lock className="w-9 h-9 text-amber-200" aria-hidden="true" />
          <h1 className="font-display text-[22px] font-bold text-gold-gradient">
            Зеркало примерки
          </h1>
          <p className="text-[15px] text-white leading-relaxed">
            Войдите в аккаунт, чтобы собирать образы, макияж и прически в виртуальной примерочной Siims.
          </p>
          <GoldButton variant="solid" onClick={() => openAuth('login')}>
            Войти в кабинет
          </GoldButton>
        </GlassCard>
      </section>
    );
  }

  return (
    <StudioView
      items={props.items}
      looks={props.looks}
      generating={props.generating}
      error={props.error}
      userAvatarUrl={user.avatarUrl}
      onAddPortrait={props.onAddPortrait}
      onGenerate={props.onGenerate}
      onDeleteLook={props.onDeleteLook}
    />
  );
}
