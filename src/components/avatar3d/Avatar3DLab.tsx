import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { CreateWardrobePayload, WardrobeItem } from '../../types/wardrobe';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';
import {
  DEFAULT_AVATAR_LAB_STATE,
  DEFAULT_BODY_PROPORTIONS,
  DEFAULT_FACE_SLIDERS,
  getModelMeta,
  loadAvatarLabState,
  saveAvatarLabState,
  type AvatarCameraPreset,
  type AvatarHudPanelId,
  type AvatarLabState,
  type BodyProportions,
  type FaceSliders,
} from './avatarTypes';
import { clearAllCachedModels, listCachedModelIds } from './engine/avatarCache';
import type { AvatarMaterialRole } from './engine/avatarSceneHelpers';
import {
  AvatarViewport,
  type AvatarViewportHandle,
  type LoadedModelInfo,
} from './AvatarViewport';
import { AvatarHudPanel } from './AvatarHudPanel';

interface Avatar3DLabProps {
  onSavePortrait?: (payload: CreateWardrobePayload) => Promise<WardrobeItem>;
}

export default function Avatar3DLab({ onSavePortrait }: Avatar3DLabProps) {
  const viewportRef = useRef<AvatarViewportHandle | null>(null);
  const [state, setState] = useState<AvatarLabState>(() => loadAvatarLabState());
  const [activePanel, setActivePanel] = useState<AvatarHudPanelId>(null);
  const [customGlbBuffer, setCustomGlbBuffer] = useState<ArrayBuffer | null>(null);
  const [cameraPreset, setCameraPreset] = useState<AvatarCameraPreset>('full');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [savingPortrait, setSavingPortrait] = useState(false);
  const [notice, setNotice] = useState('');
  const [cachedIds, setCachedIds] = useState<string[]>([]);
  const [availableAnimations, setAvailableAnimations] = useState<string[]>([]);
  const [availableBoneSlots, setAvailableBoneSlots] = useState<
    { slotId: string; label: string }[]
  >([]);
  const [materialRoles, setMaterialRoles] = useState<AvatarMaterialRole[]>([]);

  const activeModel = getModelMeta(state.modelId, state.customModelName);

  const refreshCachedIds = async () => {
    const ids = await listCachedModelIds();
    setCachedIds(ids);
  };

  useEffect(() => {
    saveAvatarLabState(state);
  }, [state]);

  useEffect(() => {
    void refreshCachedIds();
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 5200);
    return () => clearTimeout(t);
  }, [notice]);

  const updateField = <K extends keyof AvatarLabState>(key: K, val: AvatarLabState[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
  };

  const updateBody = <K extends keyof BodyProportions>(key: K, val: BodyProportions[K]) => {
    setState((prev) => ({ ...prev, body: { ...prev.body, [key]: val } }));
  };

  const updateFace = <K extends keyof FaceSliders>(key: K, val: FaceSliders[K]) => {
    setState((prev) => ({ ...prev, faceSliders: { ...prev.faceSliders, [key]: val } }));
  };

  const handleModelLoaded = (info: LoadedModelInfo) => {
    setAvailableAnimations(info.animations);
    setAvailableBoneSlots(info.availableBoneSlots);
    setMaterialRoles(info.materialRoles);
    void refreshCachedIds();
    if (state.modelId === 'custom') {
      setNotice(`Локальная модель «${state.customModelName}» открыта прямо в браузере.`);
    } else if (info.fromCache) {
      setNotice(`${activeModel.label} загружена мгновенно из кэша браузера.`);
    } else {
      setNotice(
        `${activeModel.label} получена через S3 (TTL 60 мин${
          info.s3ExpiresHuman ? `, до ${info.s3ExpiresHuman}` : ''
        }) и сохранена в IndexedDB.`
      );
    }
  };

  const handleUploadLocalGlb = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const cleanName = file.name.replace(/\.(glb|gltf)$/i, '').slice(0, 42);
      setCustomGlbBuffer(buffer);
      setState((prev) => ({
        ...prev,
        modelId: 'custom',
        customModelName: cleanName || 'Свой GLB',
        topColor: '#ffffff',
        trouserColor: '#ffffff',
        shoeColor: '#ffffff',
        skinColor: '#ffffff',
        hairColor: '#ffffff',
        eyeColor: '#ffffff',
        interactiveBones: false,
      }));
    } catch {
      setNotice('Не удалось прочитать выбранный GLB/GLTF файл.');
    }
  };

  const handleSelectCamera = (preset: AvatarCameraPreset) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  };

  const handleClearCache = async () => {
    await clearAllCachedModels();
    setCachedIds([]);
    if (state.modelId !== 'custom') setReloadTrigger((n) => n + 1);
    setNotice('Локальный кэш моделей очищен.');
  };

  const handleDownloadPng = () => {
    const dataUrl = viewportRef.current?.capturePng();
    if (!dataUrl) {
      setNotice('Не удалось сформировать снимок PNG.');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `siims-${state.modelId}-${state.body.heightCm}cm.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setNotice('Снимок PNG сохранён.');
  };

  const handleSaveAsPortrait = async () => {
    if (!onSavePortrait) return;
    const dataUrl = viewportRef.current?.capturePng();
    if (!dataUrl) {
      setNotice('Не удалось сформировать снимок PNG.');
      return;
    }
    setSavingPortrait(true);
    try {
      await onSavePortrait({
        title: `3D · ${activeModel.label} (${state.body.heightCm} см)`,
        category: 'portrait',
        imageUrl: dataUrl,
        season: 'Всесезонный',
        autoRecognize: false,
      });
      setNotice('Снимок сохранён в ваши портреты и доступен для примерки.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Не удалось сохранить портрет.');
    } finally {
      setSavingPortrait(false);
    }
  };

  const handleResetAll = () => {
    viewportRef.current?.resetBones();
    setState((prev) => ({
      ...DEFAULT_AVATAR_LAB_STATE,
      modelId: prev.modelId,
      customModelName: prev.customModelName,
      body: { ...DEFAULT_BODY_PROPORTIONS },
      faceSliders: { ...DEFAULT_FACE_SLIDERS },
    }));
    handleSelectCamera('full');
    setNotice('Все параметры сброшены.');
  };

  return (
    <div className="relative w-full h-[580px] sm:h-[680px] lg:h-[760px] p-1.5 sm:p-2 gold-border-frame rounded-none">
      <RussianOrnamentCorners variant="gold" size="sm" />

      <div className="relative w-full h-full border border-amber-200/80 overflow-hidden">
        <AvatarViewport
          ref={viewportRef}
          state={state}
          customGlbBuffer={customGlbBuffer}
          cameraPreset={cameraPreset}
          presetTrigger={presetTrigger}
          reloadTrigger={reloadTrigger}
          onModelLoaded={handleModelLoaded}
          onBonePicked={(slotId) => {
            setState((prev) => ({ ...prev, selectedBoneSlot: slotId }));
          }}
          onBoneDragPauseAnimation={() => {
            setState((prev) =>
              prev.animationPlaying ? { ...prev, animationPlaying: false } : prev
            );
          }}
        />

        <AvatarHudPanel
          activePanel={activePanel}
          onSelectPanel={setActivePanel}
          state={state}
          cachedIds={cachedIds}
          availableAnimations={availableAnimations}
          availableBoneSlots={availableBoneSlots}
          materialRoles={materialRoles}
          savingPortrait={savingPortrait}
          canSavePortrait={Boolean(onSavePortrait)}
          onUpdateField={updateField}
          onUpdateBody={updateBody}
          onUpdateFace={updateFace}
          onResetBody={() => updateField('body', { ...DEFAULT_BODY_PROPORTIONS })}
          onResetFace={() => {
            updateField('expressionId', 'soft_smile');
            updateField('faceSliders', { ...DEFAULT_FACE_SLIDERS });
          }}
          onResetBones={() => {
            viewportRef.current?.resetBones();
            setNotice('Поза скелета сброшена.');
          }}
          onSelectBone={(slotId) => {
            updateField('selectedBoneSlot', slotId);
            viewportRef.current?.selectBoneBySlot(slotId);
          }}
          onUploadLocalGlb={(file) => void handleUploadLocalGlb(file)}
          onClearCache={() => void handleClearCache()}
          onSelectCamera={handleSelectCamera}
          onDownloadPng={handleDownloadPng}
          onSavePortrait={() => void handleSaveAsPortrait()}
          onResetAll={handleResetAll}
        />

        {/* Compact top-right model badge */}
        <div
          className="pointer-events-none absolute top-3 right-3 z-10 hidden sm:flex items-center gap-2 px-2.5 py-1 border border-amber-200/70 bg-transparent text-[14px] text-amber-200"
          style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}
        >
          <span>{activeModel.label}</span>
          <span>·</span>
          <span>{activeModel.license}</span>
        </div>

        {/* Transient status notice inside bottom edge of viewport */}
        {notice && (
          <div
            className="pointer-events-none absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:max-w-sm z-20 flex items-start gap-2 border border-amber-200/85 bg-transparent px-3 py-2 text-[14px] text-white"
            style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
          >
            <Check className="w-4 h-4 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">{notice}</span>
          </div>
        )}
      </div>
    </div>
  );
}
