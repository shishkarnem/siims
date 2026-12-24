import { Download, Sparkles, Trash2 } from 'lucide-react';
import type { GeneratedLook } from '../../types/studio';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';

interface GeneratedLooksGalleryProps {
  looks: GeneratedLook[];
  onDelete: (id: string) => Promise<void>;
}

function isPngImage(url: string, format?: string): boolean {
  if (format?.toLowerCase() === 'png') return true;
  const lower = url.toLowerCase();
  return lower.startsWith('data:image/png') || /\.png(\?|$)/.test(lower);
}

export function GeneratedLooksGallery({ looks, onDelete }: GeneratedLooksGalleryProps) {
  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-gold-gradient">
        Сохраненные образы
      </h2>

      {looks.length === 0 ? (
        <GlassCard variant="white" className="py-10 text-center">
          <p className="text-[15px] text-white">
            Здесь появятся ваши сгенерированные примерки из салона Siims.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {looks.map((look, index) => {
            const isAlphaPng = isPngImage(look.resultImageUrl || '', look.outputFormat);
            const isBanana = (look.aiModel || '').includes('banana') || look.aiModel === '829';
            return (
              <GlassCard
                key={look.id}
                variant={index % 2 === 0 ? 'gold' : 'white'}
                ornamentSize="md"
                className="p-3.5 flex flex-col gap-3.5 bg-transparent"
              >
                <div className="relative z-10 aspect-[3/4] rounded-none overflow-hidden border border-amber-200/80 bg-transparent flex items-center justify-center">
                  {look.resultImageUrl ? (
                    <img
                      src={look.resultImageUrl}
                      alt={look.title}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full bg-transparent ${
                        isAlphaPng ? 'object-contain p-2' : 'object-cover object-top'
                      }`}
                    />
                  ) : (
                    <Sparkles className="w-10 h-10 text-amber-200/80" aria-hidden="true" />
                  )}
                </div>

                <div className="relative z-10 px-1.5 flex flex-col gap-2 flex-1">
                  <h3 className="font-display text-[17px] font-semibold text-gold-gradient break-words">
                    {look.title}
                  </h3>
                  <p className="text-[14px] text-white break-words">
                    {look.occasion} · {formatRussianDate(look.createdAt)}
                  </p>
                  <p className="text-[14px] text-amber-200 font-medium break-words">
                    {isBanana ? 'Основная · 1K' : 'Классическая'} ·{' '}
                    {isAlphaPng ? 'PNG (прозрачный)' : 'JPG'}
                    {look.aspectRatio ? ` · ${look.aspectRatio}` : ''}
                  </p>
                  <p className="text-[14px] text-white leading-relaxed break-words">
                    {look.stylistSummary}
                  </p>
                  <div className="pt-2 mt-auto flex flex-col gap-2">
                    {look.resultImageUrl && (
                      <a
                        href={look.resultImageUrl}
                        download={`${look.title.replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_') || 'siims-look'}.${isAlphaPng ? 'png' : 'jpg'}`}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[44px] px-4 rounded-none btn-glass-gold-outline text-[14px] font-semibold text-white flex items-center justify-center gap-2"
                      >
                        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Скачать полную картинку</span>
                      </a>
                    )}
                    <GoldButton
                      variant="white-outline"
                      fullWidth
                      onClick={() => void onDelete(look.id)}
                    >
                      <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Удалить образ</span>
                    </GoldButton>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
