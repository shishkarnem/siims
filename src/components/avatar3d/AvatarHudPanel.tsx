import { useRef } from 'react';
import {
  Bone,
  Camera,
  Download,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Save,
  Shirt,
  Smile,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { GlassDropdown } from '../ui/GlassDropdown';
import { RussianOrnamentCorners } from '../layout/RussianOrnamentFrame';
import {
  ANIMATION_LABELS,
  AVATAR_MODELS,
  CAMERA_PRESETS,
  DEFAULT_BODY_PROPORTIONS,
  DEFAULT_FACE_SLIDERS,
  EXPRESSION_PRESETS,
  EYE_COLOR_SWATCHES,
  HAIR_COLOR_SWATCHES,
  OUTFIT_OPTIONS,
  SHOE_COLOR_SWATCHES,
  SKIN_COLOR_SWATCHES,
  TOP_COLOR_SWATCHES,
  TROUSER_COLOR_SWATCHES,
  getModelMeta,
  type AvatarCameraPreset,
  type AvatarHudPanelId,
  type AvatarLabState,
  type AvatarOutfitId,
  type BodyProportions,
  type ColorSwatch,
  type FaceSliders,
} from './avatarTypes';
import type { AvatarMaterialRole } from './engine/avatarSceneHelpers';

interface AvatarHudPanelProps {
  activePanel: AvatarHudPanelId;
  onSelectPanel: (panel: AvatarHudPanelId) => void;
  state: AvatarLabState;
  cachedIds: string[];
  availableAnimations: string[];
  availableBoneSlots: { slotId: string; label: string }[];
  materialRoles: AvatarMaterialRole[];
  savingPortrait: boolean;
  canSavePortrait: boolean;
  onUpdateField: <K extends keyof AvatarLabState>(key: K, val: AvatarLabState[K]) => void;
  onUpdateBody: <K extends keyof BodyProportions>(key: K, val: BodyProportions[K]) => void;
  onUpdateFace: <K extends keyof FaceSliders>(key: K, val: FaceSliders[K]) => void;
  onResetBody: () => void;
  onResetFace: () => void;
  onResetBones: () => void;
  onSelectBone: (slotId: string) => void;
  onUploadLocalGlb: (file: File) => void;
  onClearCache: () => void;
  onSelectCamera: (preset: AvatarCameraPreset) => void;
  onDownloadPng: () => void;
  onSavePortrait: () => void;
  onResetAll: () => void;
}

const HUD_ITEMS: { id: Exclude<AvatarHudPanelId, null>; label: string; Icon: typeof UserRound }[] = [
  { id: 'models', label: 'Модели и свой GLB', Icon: UserRound },
  { id: 'outfit', label: 'Одежда и стиль', Icon: Shirt },
  { id: 'colors', label: 'Цвета кожи, волос, глаз', Icon: Palette },
  { id: 'body', label: 'Пропорции тела и вес', Icon: Ruler },
  { id: 'face', label: 'Пропорции лица и мимика', Icon: Smile },
  { id: 'pose', label: 'Скелет, позы и анимация', Icon: Bone },
  { id: 'camera', label: 'Камера и снимок', Icon: Camera },
];

function HudSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <div className="flex items-center justify-between gap-2 text-[14px]">
        <span className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] truncate">
          {label}
        </span>
        <span className="text-amber-200 font-semibold tabular-nums shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 accent-amber-300 cursor-pointer bg-white/30 rounded-none"
      />
    </label>
  );
}

function HudColorRow({
  label,
  value,
  swatches,
  onChange,
}: {
  label: string;
  value: string;
  swatches: ColorSwatch[];
  onChange: (hex: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-medium text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {label}
        </span>
        <label className="inline-flex items-center gap-1.5 text-[14px] text-white cursor-pointer border border-white/60 px-2 py-0.5">
          <span>Свой</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-5 h-5 bg-transparent border-0 cursor-pointer p-0"
            aria-label={label}
          />
        </label>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {swatches.map((sw) => {
          const active = value.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.id}
              type="button"
              title={sw.label}
              aria-label={`${label}: ${sw.label}`}
              onClick={() => onChange(sw.hex)}
              className={`h-8 w-full cursor-pointer transition-transform ${
                active ? 'border-2 border-amber-200 scale-105' : 'border border-white/60 hover:border-amber-200'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

function HudToggle({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`w-full min-h-[40px] px-3 py-1.5 rounded-none flex items-center justify-between gap-2 text-[14px] cursor-pointer transition-colors ${
        checked
          ? 'border-2 border-amber-200 text-amber-200 font-semibold'
          : 'border border-white/60 text-white hover:border-amber-200'
      }`}
    >
      <span className="truncate">{label}</span>
      <span className="shrink-0">{checked ? 'ВКЛ' : 'ВЫКЛ'}</span>
    </button>
  );
}

export function AvatarHudPanel({
  activePanel,
  onSelectPanel,
  state,
  cachedIds,
  availableAnimations,
  availableBoneSlots,
  materialRoles,
  savingPortrait,
  canSavePortrait,
  onUpdateField,
  onUpdateBody,
  onUpdateFace,
  onResetBody,
  onResetFace,
  onResetBones,
  onSelectBone,
  onUploadLocalGlb,
  onClearCache,
  onSelectCamera,
  onDownloadPng,
  onSavePortrait,
  onResetAll,
}: AvatarHudPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeMeta = getModelMeta(state.modelId, state.customModelName);
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  const hasEyeMat = materialRoles.includes('eye');

  return (
    <>
      {/* Hidden local GLB file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onUploadLocalGlb(f);
        }}
      />

      {/* Left vertical icon rail (game menu style, transparent) */}
      <div className="pointer-events-auto absolute top-3 left-3 z-20 flex flex-col gap-1.5">
        {HUD_ITEMS.map(({ id, label, Icon }) => {
          const isOpen = activePanel === id;
          return (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={isOpen}
              onClick={() => onSelectPanel(isOpen ? null : id)}
              className={`w-11 h-11 rounded-none flex items-center justify-center cursor-pointer transition-colors ${
                isOpen
                  ? 'btn-gold-solid'
                  : 'border border-amber-200/80 bg-transparent text-amber-200 hover:border-white hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* Floating transparent modal/drawer directly on the 3D viewport */}
      {activePanel && (
        <div
          className="pointer-events-auto absolute top-3 left-[62px] right-3 sm:right-auto sm:w-[330px] max-h-[calc(100%-24px)] z-20 border border-amber-200/90 bg-transparent p-3.5 overflow-y-auto flex flex-col gap-3.5"
          style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.92)' }}
        >
          <RussianOrnamentCorners variant="gold" size="xs" />

          <div className="relative z-10 flex items-center justify-between gap-2 pb-1.5 border-b border-amber-200/50">
            <h3 className="font-display text-[17px] font-semibold text-gold-gradient truncate">
              {HUD_ITEMS.find((i) => i.id === activePanel)?.label}
            </h3>
            <button
              type="button"
              onClick={() => onSelectPanel(null)}
              aria-label="Закрыть панель"
              className="w-8 h-8 border border-white/60 text-white flex items-center justify-center cursor-pointer hover:border-amber-200 hover:text-amber-200 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            {activePanel === 'models' && (
              <>
                <GlassDropdown
                  label="Выбор 3D-модели"
                  value={state.modelId}
                  options={[
                    ...AVATAR_MODELS.map((m) => ({
                      value: m.id,
                      label: `${m.label} (${m.sizeMb} МБ · ${m.license})${
                        cachedIds.includes(m.id) ? ' ✓' : ''
                      }`,
                    })),
                    ...(state.customModelName
                      ? [{ value: 'custom', label: `Свой: ${state.customModelName}` }]
                      : []),
                  ]}
                  onChange={(id) => onUpdateField('modelId', id)}
                />

                <p className="text-[14px] text-white leading-snug">
                  Активна: <span className="text-amber-200 font-semibold">{activeMeta.label}</span> · {activeMeta.subtitle}
                </p>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[44px] px-3 py-2 btn-gold-solid rounded-none flex items-center justify-center gap-2 text-[14px] font-semibold cursor-pointer"
                >
                  <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Загрузить свой .GLB / .GLTF</span>
                </button>

                <p className="text-[14px] text-white/95 leading-snug">
                  Свой файл открывается локально прямо в браузере (не занимает облако). Каталожные модели кэшируются в IndexedDB ({cachedIds.length}/{AVATAR_MODELS.length}).
                </p>

                <button
                  type="button"
                  onClick={onClearCache}
                  className="w-full min-h-[40px] px-3 py-1.5 border border-white/70 text-white rounded-none flex items-center justify-center gap-2 text-[14px] cursor-pointer hover:border-amber-200 hover:text-amber-200"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Очистить кэш моделей</span>
                </button>
              </>
            )}

            {activePanel === 'outfit' && (
              <>
                {activeMeta.hasOutfits ? (
                  <GlassDropdown
                    label="Комплект одежды"
                    value={state.outfit}
                    options={OUTFIT_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
                    onChange={(v) => onUpdateField('outfit', v as AvatarOutfitId)}
                  />
                ) : (
                  <p className="text-[14px] text-white leading-snug">
                    Модель {activeMeta.label} содержит единый комплект одежды. Для переключения 3 комплектов (костюм / рубашка / футболка) выберите девушку Rocketbox или загрузите свой .GLB.
                  </p>
                )}

                <HudColorRow
                  label="Цвет верха / костюма"
                  value={state.topColor}
                  swatches={TOP_COLOR_SWATCHES}
                  onChange={(hex) => onUpdateField('topColor', hex)}
                />

                {activeMeta.hasOutfits && state.outfit !== 'original' && (
                  <>
                    <HudColorRow
                      label="Цвет брюк"
                      value={state.trouserColor}
                      swatches={TROUSER_COLOR_SWATCHES}
                      onChange={(hex) => onUpdateField('trouserColor', hex)}
                    />
                    <HudColorRow
                      label="Цвет обуви"
                      value={state.shoeColor}
                      swatches={SHOE_COLOR_SWATCHES}
                      onChange={(hex) => onUpdateField('shoeColor', hex)}
                    />
                  </>
                )}

                <p className="text-[14px] text-amber-200/95 leading-snug border-t border-white/30 pt-2">
                  Совет: для доп. причёсок и платьев подойдут CC0-паки MakeHuman (MH2_Asset_Repository_CCO / MPFB2) — экспортируйте их в GLB и откройте через «Загрузить свой .GLB».
                </p>
              </>
            )}

            {activePanel === 'colors' && (
              <>
                <HudColorRow
                  label="Цвет кожи (тело и лицо)"
                  value={state.skinColor}
                  swatches={SKIN_COLOR_SWATCHES}
                  onChange={(hex) => onUpdateField('skinColor', hex)}
                />
                <HudColorRow
                  label="Цвет волос"
                  value={state.hairColor}
                  swatches={HAIR_COLOR_SWATCHES}
                  onChange={(hex) => onUpdateField('hairColor', hex)}
                />
                <HudColorRow
                  label="Цвет глаз"
                  value={state.eyeColor}
                  swatches={EYE_COLOR_SWATCHES}
                  onChange={(hex) => onUpdateField('eyeColor', hex)}
                />
                {!hasEyeMat && (
                  <p className="text-[14px] text-amber-200/95 leading-snug">
                    У моделей Rocketbox радужка запечена в текстуру лица — для отдельного цвета глаз переключитесь на <span className="font-semibold text-white">MPFB2 (CC0)</span> или свой GLB с материалом глаз.
                  </p>
                )}
                <HudColorRow
                  label="Цвет одежды"
                  value={state.topColor}
                  swatches={TOP_COLOR_SWATCHES}
                  onChange={(hex) => onUpdateField('topColor', hex)}
                />
              </>
            )}

            {activePanel === 'body' && (
              <>
                <div className="flex flex-col gap-2.5">
                  <HudSlider label="Рост" value={state.body.heightCm} min={155} max={190} step={1} display={`${state.body.heightCm} см`} onChange={(v) => onUpdateBody('heightCm', v)} />
                  <HudSlider label="Вес / Общий объём" value={state.body.weight} min={0.82} max={1.28} step={0.01} display={pct(state.body.weight)} onChange={(v) => onUpdateBody('weight', v)} />
                  <HudSlider label="Ширина плеч" value={state.body.shoulders} min={0.85} max={1.22} step={0.01} display={pct(state.body.shoulders)} onChange={(v) => onUpdateBody('shoulders', v)} />
                  <HudSlider label="Грудь / Верх тела" value={state.body.chest} min={0.82} max={1.3} step={0.01} display={pct(state.body.chest)} onChange={(v) => onUpdateBody('chest', v)} />
                  <HudSlider label="Талия / Живот" value={state.body.waist} min={0.76} max={1.32} step={0.01} display={pct(state.body.waist)} onChange={(v) => onUpdateBody('waist', v)} />
                  <HudSlider label="Бёдра / Таз" value={state.body.hips} min={0.82} max={1.32} step={0.01} display={pct(state.body.hips)} onChange={(v) => onUpdateBody('hips', v)} />
                  <HudSlider label="Шея" value={state.body.neck} min={0.82} max={1.22} step={0.01} display={pct(state.body.neck)} onChange={(v) => onUpdateBody('neck', v)} />
                  <HudSlider label="Руки (объём)" value={state.body.upperArms} min={0.82} max={1.28} step={0.01} display={pct(state.body.upperArms)} onChange={(v) => onUpdateBody('upperArms', v)} />
                  <HudSlider label="Предплечья" value={state.body.forearms} min={0.82} max={1.24} step={0.01} display={pct(state.body.forearms)} onChange={(v) => onUpdateBody('forearms', v)} />
                  <HudSlider label="Кисти рук" value={state.body.hands} min={0.82} max={1.24} step={0.01} display={pct(state.body.hands)} onChange={(v) => onUpdateBody('hands', v)} />
                  <HudSlider label="Бёдра ног (объём)" value={state.body.thighs} min={0.82} max={1.32} step={0.01} display={pct(state.body.thighs)} onChange={(v) => onUpdateBody('thighs', v)} />
                  <HudSlider label="Голень и икры" value={state.body.calves} min={0.82} max={1.28} step={0.01} display={pct(state.body.calves)} onChange={(v) => onUpdateBody('calves', v)} />
                  <HudSlider label="Длина ног" value={state.body.legLength} min={0.88} max={1.14} step={0.01} display={pct(state.body.legLength)} onChange={(v) => onUpdateBody('legLength', v)} />
                  <HudSlider label="Размер стоп" value={state.body.feet} min={0.85} max={1.2} step={0.01} display={pct(state.body.feet)} onChange={(v) => onUpdateBody('feet', v)} />
                </div>

                <button
                  type="button"
                  onClick={onResetBody}
                  className="w-full min-h-[40px] border border-white/70 text-white text-[14px] flex items-center justify-center gap-2 cursor-pointer hover:border-amber-200"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Сбросить пропорции тела</span>
                </button>
              </>
            )}

            {activePanel === 'face' && (
              <>
                <GlassDropdown
                  label="Выражение лица"
                  value={state.expressionId}
                  options={EXPRESSION_PRESETS.map((e) => ({ value: e.id, label: e.label }))}
                  onChange={(v) => onUpdateField('expressionId', v)}
                />

                <div className="flex flex-col gap-2.5">
                  <HudSlider label="Размер головы" value={state.faceSliders.headScale} min={0.85} max={1.18} step={0.01} display={pct(state.faceSliders.headScale)} onChange={(v) => onUpdateFace('headScale', v)} />
                  <HudSlider label="Ширина лица / челюсти" value={state.faceSliders.jawWidth} min={0.86} max={1.18} step={0.01} display={pct(state.faceSliders.jawWidth)} onChange={(v) => onUpdateFace('jawWidth', v)} />
                  <HudSlider label="Улыбка" value={state.faceSliders.smile} min={0} max={1} step={0.01} display={pct(state.faceSliders.smile)} onChange={(v) => onUpdateFace('smile', v)} />
                  <HudSlider label="Полнота губ" value={state.faceSliders.lipFullness} min={0} max={1} step={0.01} display={pct(state.faceSliders.lipFullness)} onChange={(v) => onUpdateFace('lipFullness', v)} />
                  <HudSlider label="Объём щёк" value={state.faceSliders.cheekPuff} min={0} max={1} step={0.01} display={pct(state.faceSliders.cheekPuff)} onChange={(v) => onUpdateFace('cheekPuff', v)} />
                  <HudSlider label="Кончик носа" value={state.faceSliders.noseLift} min={0} max={1} step={0.01} display={pct(state.faceSliders.noseLift)} onChange={(v) => onUpdateFace('noseLift', v)} />
                  <HudSlider label="Выдвижение челюсти" value={state.faceSliders.jawForward} min={0} max={1} step={0.01} display={pct(state.faceSliders.jawForward)} onChange={(v) => onUpdateFace('jawForward', v)} />
                  <HudSlider label="Брови выше" value={state.faceSliders.browRaise} min={0} max={1} step={0.01} display={pct(state.faceSliders.browRaise)} onChange={(v) => onUpdateFace('browRaise', v)} />
                  <HudSlider label="Свести брови" value={state.faceSliders.browFurrow} min={0} max={1} step={0.01} display={pct(state.faceSliders.browFurrow)} onChange={(v) => onUpdateFace('browFurrow', v)} />
                  <HudSlider label="Прищур" value={state.faceSliders.squint} min={0} max={1} step={0.01} display={pct(state.faceSliders.squint)} onChange={(v) => onUpdateFace('squint', v)} />
                  <HudSlider label="Шире глаза" value={state.faceSliders.eyeWide} min={0} max={1} step={0.01} display={pct(state.faceSliders.eyeWide)} onChange={(v) => onUpdateFace('eyeWide', v)} />
                  <HudSlider label="Открыть рот" value={state.faceSliders.mouthOpen} min={0} max={1} step={0.01} display={pct(state.faceSliders.mouthOpen)} onChange={(v) => onUpdateFace('mouthOpen', v)} />
                  <HudSlider label="Взгляд X" value={state.faceSliders.gazeX} min={-1} max={1} step={0.02} display={state.faceSliders.gazeX.toFixed(2)} onChange={(v) => onUpdateFace('gazeX', v)} />
                  <HudSlider label="Взгляд Y" value={state.faceSliders.gazeY} min={-1} max={1} step={0.02} display={state.faceSliders.gazeY.toFixed(2)} onChange={(v) => onUpdateFace('gazeY', v)} />
                </div>

                <button
                  type="button"
                  onClick={onResetFace}
                  className="w-full min-h-[40px] border border-white/70 text-white text-[14px] flex items-center justify-center gap-2 cursor-pointer hover:border-amber-200"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Сбросить лицо</span>
                </button>
              </>
            )}

            {activePanel === 'pose' && (
              <>
                <HudToggle
                  label="Режим скелета (клик по телу)"
                  checked={state.interactiveBones}
                  onToggle={() => onUpdateField('interactiveBones', !state.interactiveBones)}
                />

                {state.interactiveBones && (
                  <>
                    <p className="text-[14px] text-amber-200 leading-snug">
                      Кликните на голову, руку, корпус или ногу на модели — появятся кольца вращения кости.
                    </p>
                    {availableBoneSlots.length > 0 && (
                      <GlassDropdown
                        label="Выбранная кость"
                        value={state.selectedBoneSlot}
                        options={availableBoneSlots.map((b) => ({
                          value: b.slotId,
                          label: b.label,
                        }))}
                        onChange={onSelectBone}
                      />
                    )}
                    <button
                      type="button"
                      onClick={onResetBones}
                      className="w-full min-h-[40px] border border-white/70 text-white text-[14px] flex items-center justify-center gap-2 cursor-pointer hover:border-amber-200"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Сбросить позу костей</span>
                    </button>
                  </>
                )}

                <div className="border-t border-white/30 pt-2.5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (state.interactiveBones) {
                        onUpdateField('interactiveBones', false);
                        onUpdateField('animationPlaying', true);
                      } else {
                        onUpdateField('animationPlaying', !state.animationPlaying);
                      }
                    }}
                    className="w-full min-h-[42px] btn-gold-solid rounded-none flex items-center justify-center gap-2 text-[14px] font-semibold cursor-pointer"
                  >
                    {state.animationPlaying && !state.interactiveBones ? (
                      <Pause className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {state.animationPlaying && !state.interactiveBones
                        ? 'Пауза анимации'
                        : 'Запустить анимацию'}
                    </span>
                  </button>

                  {availableAnimations.length > 0 && (
                    <GlassDropdown
                      label="Выбор анимации"
                      value={state.animationName}
                      options={availableAnimations.map((name) => ({
                        value: name,
                        label: ANIMATION_LABELS[name] || name,
                      }))}
                      onChange={(name) => {
                        onUpdateField('interactiveBones', false);
                        onUpdateField('animationName', name);
                        onUpdateField('animationPlaying', true);
                      }}
                    />
                  )}

                  <HudSlider
                    label="Скорость анимации"
                    value={state.animationSpeed}
                    min={0.25}
                    max={2}
                    step={0.05}
                    display={`${state.animationSpeed.toFixed(2)}×`}
                    onChange={(v) => onUpdateField('animationSpeed', v)}
                  />
                </div>
              </>
            )}

            {activePanel === 'camera' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAMERA_PRESETS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onSelectCamera(cam.id)}
                      className="min-h-[40px] border border-amber-200/80 text-white text-[14px] cursor-pointer hover:border-white hover:text-amber-200"
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>

                <HudToggle
                  label="Естественное моргание"
                  checked={state.autoBlink}
                  onToggle={() => onUpdateField('autoBlink', !state.autoBlink)}
                />
                <HudToggle
                  label="Вращение подиума"
                  checked={state.turntable}
                  onToggle={() => onUpdateField('turntable', !state.turntable)}
                />

                <div className="border-t border-white/30 pt-2.5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onDownloadPng}
                    className="w-full min-h-[40px] border border-white/75 text-white text-[14px] flex items-center justify-center gap-2 cursor-pointer hover:border-amber-200"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Скачать PNG</span>
                  </button>
                  {canSavePortrait && (
                    <button
                      type="button"
                      disabled={savingPortrait}
                      onClick={onSavePortrait}
                      className="w-full min-h-[42px] btn-gold-solid text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" aria-hidden="true" />
                      <span>{savingPortrait ? 'Сохраняем...' : 'Сохранить портрет'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onResetAll}
                    className="w-full min-h-[40px] border border-white/60 text-white text-[14px] flex items-center justify-center gap-2 cursor-pointer hover:border-amber-200"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Полный сброс</span>
                  </button>
                </div>
              </>
            )}

            {/* Quick sanity reset markers not shown in UI */}
            <span className="hidden" data-defaults={`${DEFAULT_BODY_PROPORTIONS.heightCm}-${DEFAULT_FACE_SLIDERS.headScale}`} />
          </div>
        </div>
      )}
    </>
  );
}
