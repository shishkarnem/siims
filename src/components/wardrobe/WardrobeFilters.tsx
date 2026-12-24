import { Plus, Search } from 'lucide-react';
import { CATEGORY_FILTER_OPTIONS } from '../../utils/constants';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

interface WardrobeFiltersProps {
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  totalCount: number;
  onOpenUpload: () => void;
}

export function WardrobeFilters({
  categoryFilter,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  totalCount,
  onOpenUpload,
}: WardrobeFiltersProps) {
  return (
    <GlassCard
      variant="gold"
      ornamentSize="md"
      sheen={false}
      className="flat-on-mobile flex flex-col gap-5 p-4 sm:p-7 md:p-8"
    >
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[24px] sm:text-[32px] font-bold text-gold-gradient leading-tight">
            Мой гардероб
          </h1>
          <p className="mt-1.5 text-[15px] text-white tabular-nums">
            В коллекции: {totalCount} поз. · Одежда, обувь, аксессуары, макияж и прически
          </p>
        </div>
        <GoldButton variant="solid" onClick={onOpenUpload} className="w-full sm:w-auto">
          <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Загрузить фото</span>
        </GoldButton>
      </div>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-3.5 pt-1 items-center">
        <div className="md:col-span-4 lg:col-span-3">
          <GlassDropdown
            label="Фильтр по категории"
            value={categoryFilter}
            options={CATEGORY_FILTER_OPTIONS}
            onChange={onCategoryChange}
          />
        </div>
        <div className="md:col-span-8 lg:col-span-9 relative">
          <Search
            className="w-5 h-5 text-white/90 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск по названию, цвету или тегу..."
            aria-label="Поиск по гардеробу"
            className="w-full min-h-[48px] pl-11 pr-4 rounded-none input-glass text-[15px]"
          />
        </div>
      </div>
    </GlassCard>
  );
}
