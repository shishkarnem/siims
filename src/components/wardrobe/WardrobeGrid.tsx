import { Shirt } from 'lucide-react';
import type { WardrobeItem } from '../../types/wardrobe';
import { getCategoryLabel } from '../../utils/constants';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';

interface WardrobeGridProps {
  items: WardrobeItem[];
  onSelect: (item: WardrobeItem) => void;
}

function isPngImage(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.startsWith('data:image/png') || /\.png(\?|$)/.test(lower);
}

export function WardrobeGrid({ items, onSelect }: WardrobeGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {items.map((item, idx) => {
        const isGold = idx % 2 === 0;
        const isAlphaPng = isPngImage(item.imageUrl || '');
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 rounded-none min-w-0 transition-transform duration-300 hover:-translate-y-1 bg-transparent"
          >
            <div
              className={`${
                isGold ? 'gold-border-frame' : 'liquid-glass-white'
              } rounded-none mirror-sheen p-3 h-full flex flex-col gap-3 bg-transparent`}
            >
              <span className="mirror-sheen-layer" aria-hidden="true" />
              <RussianOrnamentCorners variant={isGold ? 'gold' : 'white'} size="md" />

              <div className="aspect-[4/4.6] w-full rounded-none overflow-hidden border border-amber-200/80 relative flex items-center justify-center z-10 bg-transparent">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full bg-transparent transition-transform duration-500 group-hover:scale-[1.05] ${
                      isAlphaPng ? 'object-contain p-2' : 'object-cover object-center'
                    }`}
                  />
                ) : (
                  <Shirt className="w-10 h-10 text-white" aria-hidden="true" />
                )}
                <div className="absolute inset-x-0 bottom-0 p-3.5 pt-8 scrim-azure">
                  <h3 className="font-display text-[15px] font-semibold text-gold-gradient leading-snug break-words">
                    {item.title}
                  </h3>
                </div>
              </div>

              <div className="px-1.5 pb-1 flex flex-col gap-1 min-w-0 flex-1 relative z-10">
                <p className="text-[14px] text-white font-medium break-words">
                  {getCategoryLabel(item.category)}
                  {item.color ? ` · ${item.color}` : ''}
                </p>
                {item.aiDescription && (
                  <p className="text-[14px] text-white/95 line-clamp-2 break-words mt-0.5">
                    {item.aiDescription}
                  </p>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
