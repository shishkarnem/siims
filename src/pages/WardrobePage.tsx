import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppModal } from '../context/AppModalContext';
import type { CreateWardrobePayload, WardrobeItem } from '../types/wardrobe';
import { WardrobeView } from '../components/wardrobe/WardrobeView';
import { GlassCard } from '../components/ui/GlassCard';
import { GoldButton } from '../components/ui/GoldButton';

interface WardrobePageProps {
  items: WardrobeItem[];
  loading: boolean;
  error: string;
  onAdd: (payload: CreateWardrobePayload) => Promise<WardrobeItem>;
  onUpdate: (
    id: string,
    payload: Partial<Pick<WardrobeItem, 'title' | 'category' | 'color' | 'season' | 'brand' | 'aiDescription'>>
  ) => Promise<WardrobeItem>;
  onRecognize: (id: string) => Promise<WardrobeItem>;
  onDelete: (id: string) => Promise<void>;
}

export function WardrobePage(props: WardrobePageProps) {
  const { user } = useAuth();
  const { openAuth } = useAppModal();

  if (!user) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 pt-12 pb-16">
        <GlassCard variant="gold" ornamentSize="lg" className="text-center flex flex-col items-center gap-4 p-8">
          <Lock className="w-9 h-9 text-amber-200" aria-hidden="true" />
          <h1 className="font-display text-[22px] font-bold text-gold-gradient">
            Личный гардероб
          </h1>
          <p className="text-[15px] text-white leading-relaxed">
            Войдите или зарегистрируйтесь, чтобы загружать свои вещи, обувь, аксессуары, макияж и прически.
          </p>
          <GoldButton variant="solid" onClick={() => openAuth('login')}>
            Войти в кабинет
          </GoldButton>
        </GlassCard>
      </section>
    );
  }

  return (
    <WardrobeView
      items={props.items}
      loading={props.loading}
      error={props.error}
      onAdd={props.onAdd}
      onUpdate={props.onUpdate}
      onRecognize={props.onRecognize}
      onDelete={props.onDelete}
    />
  );
}
