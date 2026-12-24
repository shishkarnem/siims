import { useMemo, useState } from 'react';
import { AlertCircle, Shirt } from 'lucide-react';
import type { CreateWardrobePayload, WardrobeItem } from '../../types/wardrobe';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';
import { WardrobeFilters } from './WardrobeFilters';
import { WardrobeGrid } from './WardrobeGrid';
import { UploadItemModal } from './UploadItemModal';
import { ItemDetailModal } from './ItemDetailModal';

interface WardrobeViewProps {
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

export function WardrobeView({
  items,
  loading,
  error,
  onAdd,
  onUpdate,
  onRecognize,
  onDelete,
}: WardrobeViewProps) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<WardrobeItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.aiTags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [items, categoryFilter, searchQuery]);

  return (
    <section className="w-full px-[3%] md:px-[5%] pt-4 md:pt-6 pb-10 flex flex-col gap-5 md:gap-6">
      <WardrobeFilters
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalCount={items.length}
        onOpenUpload={() => setUploadOpen(true)}
      />

      {error && (
        <GlassCard variant="gold" className="flex items-start gap-3 max-md:p-4">
          <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[15px] text-white break-words">{error}</p>
        </GlassCard>
      )}

      {loading ? (
        <GlassCard variant="white" className="py-12 text-center max-md:p-6">
          <p className="text-[16px] text-white">Загружаем ваш гардероб...</p>
        </GlassCard>
      ) : filteredItems.length === 0 ? (
        <GlassCard variant="white" className="py-10 md:py-14 px-5 text-center flex flex-col items-center gap-4">
          <Shirt className="w-10 h-10 text-amber-200" aria-hidden="true" />
          <div className="max-w-lg">
            <h2 className="font-display text-[20px] sm:text-[22px] font-semibold text-gold-gradient">
              В этом разделе пока пусто
            </h2>
            <p className="mt-2 text-[15px] text-white">
              Загрузите первую фотографию или сбросьте фильтр категории, чтобы увидеть всю коллекцию.
            </p>
          </div>
          <GoldButton variant="gold-outline" onClick={() => setUploadOpen(true)}>
            Добавить фотографию
          </GoldButton>
        </GlassCard>
      ) : (
        <WardrobeGrid items={filteredItems} onSelect={setSelectedItem} />
      )}

      <UploadItemModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onCreate={async (payload) => {
          await onAdd(payload);
        }}
      />

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onUpdate={async (id, patch) => {
          const updated = await onUpdate(id, patch);
          setSelectedItem(updated);
          return updated;
        }}
        onRecognize={async (id) => {
          const updated = await onRecognize(id);
          setSelectedItem(updated);
          return updated;
        }}
        onDelete={onDelete}
      />
    </section>
  );
}
