import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import { useAppModal } from '../../context/AppModalContext';
import { useAssets } from '../../context/AssetsContext';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

export function AssistantLauncher() {
  const { openAssistant } = useAppModal();
  const { assets } = useAssets();

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="hidden md:block fixed bottom-6 left-6 z-40">
      <button
        type="button"
        onClick={openAssistant}
        aria-label="Открыть ИИ-ассистента Siims"
        title="ИИ-ассистент Siims"
        className="relative w-[60px] h-[60px] p-2 rounded-none bg-transparent backdrop-blur-md border border-amber-200/85 mirror-sheen mirror-sheen-auto animate-assistant-glow flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.07] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
      >
        <span className="mirror-sheen-layer" aria-hidden="true" />
        <RussianOrnamentCorners variant="gold" size="xs" />
        {assets.logo ? (
          <img
            src={assets.logo}
            alt="ИИ-ассистент Siims"
            referrerPolicy="no-referrer"
            className="relative z-10 w-full h-full object-contain bg-transparent block pointer-events-none animate-logo-gold-glow"
          />
        ) : (
          <Sparkles className="relative z-10 w-6 h-6 text-amber-200 animate-logo-gold-glow" aria-hidden="true" />
        )}
      </button>
    </div>,
    document.body
  );
}
