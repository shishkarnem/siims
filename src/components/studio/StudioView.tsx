import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Box, Check, Palette, Shirt } from 'lucide-react';
import type { CreateWardrobePayload, WardrobeItem } from '../../types/wardrobe';
import type { GeneratedLook } from '../../types/studio';
import type { GenerateLookInput } from '../../hooks/useStudio';
import { useResetCountdown } from '../../hooks/useResetCountdown';
import { MAX_LOOK_WARDROBE_ITEMS } from '../../utils/constants';
import { useAssets } from '../../context/AssetsContext';
import { useAuth } from '../../context/AuthContext';
import { workspaceApi } from '../../services/workspaceApi';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';
import { AvatarSelector } from './AvatarSelector';
import { LookBuilderPanel } from './LookBuilderPanel';
import { GeneratedLooksGallery } from './GeneratedLooksGallery';
import { BeautyStudioPanel } from '../beauty/BeautyStudioPanel';
import type { BananaUiSettings } from './BananaSettingsPanel';

const Avatar3DLab = lazy(() => import('../avatar3d/Avatar3DLab'));

type StudioTab = 'tryon' | 'beauty' | 'avatar3d';

function parseStudioTab(raw: string | null): StudioTab {
  if (raw === 'beauty') return 'beauty';
  if (raw === 'avatar3d') return 'avatar3d';
  return 'tryon';
}

interface StudioViewProps {
  items: WardrobeItem[];
  looks: GeneratedLook[];
  generating: boolean;
  error: string;
  userAvatarUrl?: string;
  onAddPortrait?: (payload: CreateWardrobePayload) => Promise<WardrobeItem>;
  onGenerate: (payload: GenerateLookInput) => Promise<GeneratedLook>;
  onDeleteLook: (id: string) => Promise<void>;
}

export function StudioView({
  items,
  looks,
  generating,
  error,
  userAvatarUrl,
  onAddPortrait,
  onGenerate,
  onDeleteLook,
}: StudioViewProps) {
  const { assets } = useAssets();
  const { user, dailyUsage, syncEconomy } = useAuth();
  const resetCountdown = useResetCountdown(dailyUsage?.nextResetAt);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = parseStudioTab(searchParams.get('tab'));
  const [studioTab, setStudioTab] = useState<StudioTab>(initialTab);
  const [transferNotice, setTransferNotice] = useState('');

  useEffect(() => {
    setStudioTab(parseStudioTab(searchParams.get('tab')));
  }, [searchParams]);

  const handleSelectTab = (next: StudioTab) => {
    setStudioTab(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'tryon') {
      params.delete('tab');
    } else {
      params.set('tab', next);
    }
    setSearchParams(params, { replace: true });
  };

  const portraitItems = useMemo(() => items.filter((i) => i.category === 'portrait'), [items]);
  const wardrobeItems = useMemo(() => items.filter((i) => i.category !== 'portrait'), [items]);

  const [avatarUrl, setAvatarUrl] = useState(
    portraitItems[0]?.imageUrl || userAvatarUrl || assets.casualLook
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    wardrobeItems.slice(0, 2).map((i) => i.id)
  );
  const [title, setTitle] = useState('Мой образ Siims');
  const [occasion, setOccasion] = useState('Вечерний выход');
  const [wish, setWish] = useState('');
  const [collageComment, setCollageComment] = useState('');
  const [selectingCollage, setSelectingCollage] = useState(false);
  const [makeupNote, setMakeupNote] = useState('Сияющий тон, мягкий золотой акцент');
  const [hairstyleNote, setHairstyleNote] = useState('Гладкий пучок или мягкие волны');
  const [localError, setLocalError] = useState('');
  const [bananaSettings, setBananaSettings] = useState<BananaUiSettings>({
    model: '829',
    aspectRatio: '4:5',
    outputFormat: 'jpg',
    accentStyle: 'gold_callouts',
    collageBlocks: {
      fullLook: true,
      hairstyleProfile: false,
      makeupBlock: false,
      itemCallouts: true,
      beautyInfographic: false,
      posterTitle: false,
    },
  });

  useEffect(() => {
    if (!avatarUrl && (portraitItems[0]?.imageUrl || userAvatarUrl || assets.casualLook)) {
      setAvatarUrl(portraitItems[0]?.imageUrl || userAvatarUrl || assets.casualLook);
    }
  }, [avatarUrl, portraitItems, userAvatarUrl, assets.casualLook]);

  const handleToggleItem = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= MAX_LOOK_WARDROBE_ITEMS) {
        setLocalError(
          `Можно выбрать не более ${MAX_LOOK_WARDROBE_ITEMS} предметов гардероба (1 фото себя + 13 предметов = 14 референсов).`
        );
        return prev;
      }
      setLocalError('');
      return [...prev, id];
    });
  };

  const handleSelectCollage = async () => {
    setLocalError('');
    setCollageComment('');
    setSelectingCollage(true);
    try {
      const res = await workspaceApi.selectCollage({
        occasion: occasion.trim() || 'Повседневный выход',
        wish: wish.trim(),
      });
      setSelectedIds(res.itemIds.slice(0, MAX_LOOK_WARDROBE_ITEMS));
      if (res.title) setTitle(res.title);
      if (res.makeupNote) setMakeupNote(res.makeupNote);
      if (res.hairstyleNote) setHairstyleNote(res.hairstyleNote);
      setCollageComment(res.comment || 'Подборка готова — при необходимости измените плитки вручную.');
      syncEconomy(res.balanceIirki);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Не удалось подобрать коллаж.');
    } finally {
      setSelectingCollage(false);
    }
  };

  const handleGenerate = async () => {
    setLocalError('');
    try {
      await onGenerate({
        title: title.trim() || 'Мой образ Siims',
        occasion: occasion.trim() || 'Повседневный выход',
        avatarUrl,
        itemIds: selectedIds.slice(0, MAX_LOOK_WARDROBE_ITEMS),
        makeupNote: makeupNote.trim(),
        hairstyleNote: hairstyleNote.trim(),
        model: bananaSettings.model,
        aspectRatio: bananaSettings.aspectRatio,
        outputFormat: bananaSettings.outputFormat,
        background: bananaSettings.outputFormat === 'png' ? 'transparent' : 'opaque',
        accentStyle: bananaSettings.accentStyle,
        collageBlocks: bananaSettings.collageBlocks,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Ошибка генерации образа.');
    }
  };

  const handleApplyFromBeauty = (patch: { makeupNote?: string; hairstyleNote?: string }) => {
    const parts: string[] = [];
    if (patch.hairstyleNote) {
      setHairstyleNote(patch.hairstyleNote);
      parts.push('причёска / оттенок волос');
    }
    if (patch.makeupNote) {
      setMakeupNote(patch.makeupNote);
      parts.push('палитра макияжа');
    }
    setTransferNotice(
      parts.length > 0
        ? `Перенесено из паспорта стиля: ${parts.join(' и ')}.`
        : 'Параметры обновлены.'
    );
    handleSelectTab('tryon');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayError = localError || error;
  const freeGenLeft = dailyUsage?.freeGenerationsLeft ?? 1;
  const freeUploadsLeft = dailyUsage?.freeRecognitionsLeft ?? 10;
  const freeUploadsLimit = dailyUsage?.freeRecognitionsLimit ?? 10;
  const uploadsBlocked = freeUploadsLeft <= 0 && (user?.balanceIirki ?? 0) < 1;

  return (
    <section className="w-full px-[3%] md:px-[5%] pt-4 md:pt-6 pb-10 flex flex-col gap-5 md:gap-8">
      <GlassCard variant="gold" ornamentSize="lg" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-[22px] sm:text-[30px] font-bold text-gold-gradient leading-tight">
            {studioTab === 'beauty'
              ? 'Бьюти-разбор · Паспорт стиля'
              : studioTab === 'avatar3d'
                ? 'Интерактивный 3D-аватар'
                : 'Виртуальная примерочная'}
          </h1>
          <span className="border border-amber-200/80 px-3 py-1 text-[14px] font-semibold text-amber-200 tabular-nums">
            {user?.balanceIirki ?? 0} ИИрок · Беспл. генерация: {freeGenLeft}/1 · Сброс {resetCountdown}
          </span>
        </div>
        <p className="text-[15px] text-white leading-relaxed">
          {studioTab === 'beauty'
            ? 'Персональный разбор внешности по селфи анфас за 10 ИИрок: проверка света, 5 оттенков волос, 3 длины стрижки, 2 палитры макияжа, базовый уход и постер-инфографика.'
            : studioTab === 'avatar3d'
              ? '9 реалистичных 3D-моделей (8 Microsoft Rocketbox по лицензии MIT + MakeHuman MPFB2 по CC0): загрузка через временную ссылку S3 (60 мин) с постоянным кэшем IndexedDB в браузере, 13 анимаций, смена одежды, перекраска ткани с сохранением фактуры и лицевые морфы.'
              : 'До 14 референсов (1 фото себя + до 13 предметов гардероба). Любая генерация: 1 бесплатно в день (сброс в 01:00 МСК), далее 10 ИИрок.'}
        </p>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
          <GoldButton
            variant={studioTab === 'tryon' ? 'solid' : 'white-outline'}
            onClick={() => handleSelectTab('tryon')}
            className="w-full sm:w-auto whitespace-normal text-center"
          >
            <Shirt className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Примерка образа</span>
          </GoldButton>
          <GoldButton
            variant={studioTab === 'beauty' ? 'solid' : 'gold-outline'}
            onClick={() => handleSelectTab('beauty')}
            className="w-full sm:w-auto whitespace-normal text-center"
          >
            <Palette className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Бьюти-разбор (10 ИИрок)</span>
          </GoldButton>
          <GoldButton
            variant={studioTab === 'avatar3d' ? 'solid' : 'gold-outline'}
            onClick={() => handleSelectTab('avatar3d')}
            className="w-full sm:w-auto whitespace-normal text-center"
          >
            <Box className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>3D-аватар</span>
          </GoldButton>
        </div>
      </GlassCard>

      {studioTab === 'beauty' ? (
        <BeautyStudioPanel
          portraits={portraitItems}
          defaultSelfieUrl={avatarUrl}
          onApplyToTryOn={handleApplyFromBeauty}
        />
      ) : studioTab === 'avatar3d' ? (
        <Suspense
          fallback={
            <GlassCard variant="gold" className="min-h-[320px] flex items-center justify-center p-6 text-center">
              <p className="text-[16px] text-amber-200">Загружаем интерактивную 3D-сцену...</p>
            </GlassCard>
          }
        >
          <Avatar3DLab onSavePortrait={onAddPortrait} />
        </Suspense>
      ) : (
        <>
          {transferNotice && (
            <GlassCard variant="gold" className="flex items-start gap-3 max-md:p-4">
              <Check className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[15px] text-white break-words">{transferNotice}</p>
            </GlassCard>
          )}

          {displayError && (
            <GlassCard variant="gold" className="flex items-start gap-3 max-md:p-4">
              <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[15px] text-white break-words">{displayError}</p>
            </GlassCard>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start">
            <div className="lg:col-span-5">
              <AvatarSelector
                avatarUrl={avatarUrl}
                portraits={portraitItems}
                uploadsBlocked={uploadsBlocked}
                resetCountdown={resetCountdown}
                freeUploadsLeft={freeUploadsLeft}
                freeUploadsLimit={freeUploadsLimit}
                onChange={setAvatarUrl}
                onSavePortrait={onAddPortrait}
                onError={setLocalError}
              />
            </div>
            <div className="lg:col-span-7">
              <LookBuilderPanel
                items={wardrobeItems}
                selectedIds={selectedIds}
                onToggleItem={handleToggleItem}
                title={title}
                onTitleChange={setTitle}
                occasion={occasion}
                onOccasionChange={setOccasion}
                wish={wish}
                onWishChange={setWish}
                collageComment={collageComment}
                selectingCollage={selectingCollage}
                onSelectCollage={() => void handleSelectCollage()}
                makeupNote={makeupNote}
                onMakeupNoteChange={setMakeupNote}
                hairstyleNote={hairstyleNote}
                onHairstyleNoteChange={setHairstyleNote}
                bananaSettings={bananaSettings}
                onBananaSettingsChange={setBananaSettings}
                freeGenerationsLeft={freeGenLeft}
                resetCountdown={resetCountdown}
                generating={generating}
                onGenerate={() => void handleGenerate()}
              />
            </div>
          </div>

          <GeneratedLooksGallery looks={looks} onDelete={onDeleteLook} />
        </>
      )}
    </section>
  );
}
