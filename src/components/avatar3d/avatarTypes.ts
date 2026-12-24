export type AvatarModelFamily = 'rocketbox' | 'mpfb' | 'custom';
export type AvatarOutfitId = 'original' | 'shirt' | 'tee';
export type AvatarCameraPreset = 'full' | 'portrait' | 'threeQuarter' | 'back';
export type AvatarHudPanelId =
  | 'models'
  | 'outfit'
  | 'colors'
  | 'body'
  | 'face'
  | 'pose'
  | 'camera'
  | null;

export interface AvatarModelMeta {
  id: string;
  label: string;
  subtitle: string;
  family: AvatarModelFamily;
  license: 'MIT' | 'CC0' | 'Local';
  sizeMb: number;
  version: string;
  hasAnimations: boolean;
  hasOutfits: boolean;
  morphCount: number;
}

export interface ColorSwatch {
  id: string;
  label: string;
  hex: string;
}

export interface ExpressionPreset {
  id: string;
  label: string;
  weights: Record<string, number>;
}

export interface FaceSliders {
  smile: number;
  browRaise: number;
  browFurrow: number;
  squint: number;
  eyeWide: number;
  gazeX: number;
  gazeY: number;
  mouthOpen: number;
  cheekPuff: number;
  noseLift: number;
  lipFullness: number;
  jawForward: number;
  headScale: number;
  jawWidth: number;
}

export interface BodyProportions {
  heightCm: number;
  weight: number;
  neck: number;
  shoulders: number;
  chest: number;
  waist: number;
  hips: number;
  upperArms: number;
  forearms: number;
  hands: number;
  thighs: number;
  calves: number;
  legLength: number;
  feet: number;
}

export interface AvatarLabState {
  modelId: string;
  customModelName: string;
  outfit: AvatarOutfitId;
  topColor: string;
  trouserColor: string;
  shoeColor: string;
  skinColor: string;
  hairColor: string;
  eyeColor: string;
  expressionId: string;
  faceSliders: FaceSliders;
  body: BodyProportions;
  animationName: string;
  animationPlaying: boolean;
  animationSpeed: number;
  interactiveBones: boolean;
  selectedBoneSlot: string;
  autoBlink: boolean;
  turntable: boolean;
}

export interface BoneSlotOption {
  id: string;
  label: string;
  patterns: string[];
}

export const SKELETON_BONE_SLOTS: BoneSlotOption[] = [
  { id: 'head', label: 'Голова', patterns: ['mixamorig:head', 'head'] },
  { id: 'neck', label: 'Шея', patterns: ['mixamorig:neck', 'neck'] },
  { id: 'chest', label: 'Грудь / Верх спины', patterns: ['mixamorig:spine2', 'spine2', 'chest', 'upperchest'] },
  { id: 'waist', label: 'Талия / Поясница', patterns: ['mixamorig:spine1', 'mixamorig:spine', 'spine1', 'spine'] },
  { id: 'hips', label: 'Таз / Корпус', patterns: ['mixamorig:hips', 'hips', 'pelvis'] },
  { id: 'leftShoulder', label: 'Левое плечо', patterns: ['mixamorig:leftshoulder', 'leftshoulder'] },
  { id: 'leftArm', label: 'Левая рука (плечо)', patterns: ['mixamorig:leftarm', 'leftarm', 'leftupperarm'] },
  { id: 'leftForeArm', label: 'Левое предплечье', patterns: ['mixamorig:leftforearm', 'leftforearm', 'leftlowerarm'] },
  { id: 'leftHand', label: 'Левая кисть', patterns: ['mixamorig:lefthand', 'lefthand'] },
  { id: 'rightShoulder', label: 'Правое плечо', patterns: ['mixamorig:rightshoulder', 'rightshoulder'] },
  { id: 'rightArm', label: 'Правая рука (плечо)', patterns: ['mixamorig:rightarm', 'rightarm', 'rightupperarm'] },
  { id: 'rightForeArm', label: 'Правое предплечье', patterns: ['mixamorig:rightforearm', 'rightforearm', 'rightlowerarm'] },
  { id: 'rightHand', label: 'Правая кисть', patterns: ['mixamorig:righthand', 'righthand'] },
  { id: 'leftUpLeg', label: 'Левое бедро', patterns: ['mixamorig:leftupleg', 'leftupleg', 'leftthigh'] },
  { id: 'leftLeg', label: 'Левая голень', patterns: ['mixamorig:leftleg', 'leftleg', 'leftcalf'] },
  { id: 'leftFoot', label: 'Левая стопа', patterns: ['mixamorig:leftfoot', 'leftfoot'] },
  { id: 'rightUpLeg', label: 'Правое бедро', patterns: ['mixamorig:rightupleg', 'rightupleg', 'rightthigh'] },
  { id: 'rightLeg', label: 'Правая голень', patterns: ['mixamorig:rightleg', 'rightleg', 'rightcalf'] },
  { id: 'rightFoot', label: 'Правая стопа', patterns: ['mixamorig:rightfoot', 'rightfoot'] },
];

export const AVATAR_LAB_STORAGE_KEY = 'siims_avatar3d_lab_v3';

export const AVATAR_MODELS: AvatarModelMeta[] = [
  { id: 'sophia', label: 'Sophia', subtitle: 'Деловой силуэт · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 10.6, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'emma', label: 'Emma', subtitle: 'Повседневный · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 12.1, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'mia', label: 'Mia', subtitle: 'Smart casual · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 13.4, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'olivia', label: 'Olivia', subtitle: 'Smart casual · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 12.7, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'priya', label: 'Priya', subtitle: 'Повседневный · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 12.9, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'aisha', label: 'Aisha', subtitle: 'Деловой силуэт · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 12.1, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'mei', label: 'Mei', subtitle: 'Повседневный · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 13.2, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'hannah', label: 'Hannah', subtitle: 'Повседневный · MIT', family: 'rocketbox', license: 'MIT', sizeMb: 11.6, version: '1.0', hasAnimations: true, hasOutfits: true, morphCount: 52 },
  { id: 'mpfb', label: 'MPFB2 (CC0)', subtitle: 'MakeHuman · 66 эмоций · CC0', family: 'mpfb', license: 'CC0', sizeMb: 35.1, version: '1.0', hasAnimations: false, hasOutfits: false, morphCount: 66 },
];

export const OUTFIT_OPTIONS: { id: AvatarOutfitId; label: string }[] = [
  { id: 'original', label: 'Оригинальный образ' },
  { id: 'shirt', label: 'Рубашка и брюки' },
  { id: 'tee', label: 'Футболка и брюки' },
];

export const SKIN_COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'orig', label: 'Исходный', hex: '#ffffff' },
  { id: 'porcelain', label: 'Фарфор', hex: '#fff4ec' },
  { id: 'warm', label: 'Тёплый', hex: '#f2d9c2' },
  { id: 'tan', label: 'Загар', hex: '#d8b08c' },
  { id: 'caramel', label: 'Карамель', hex: '#b88560' },
  { id: 'deep', label: 'Глубокий', hex: '#7f543b' },
];

export const HAIR_COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'orig', label: 'Исходный', hex: '#ffffff' },
  { id: 'platinum', label: 'Платина', hex: '#eee2c9' },
  { id: 'honey', label: 'Медовый', hex: '#cfa66c' },
  { id: 'copper', label: 'Медный', hex: '#ad5e3e' },
  { id: 'chestnut', label: 'Каштан', hex: '#6e4732' },
  { id: 'espresso', label: 'Эспрессо', hex: '#342620' },
];

export const EYE_COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'orig', label: 'Исходный', hex: '#ffffff' },
  { id: 'sapphire', label: 'Сапфир', hex: '#6a97d4' },
  { id: 'slate', label: 'Серо-голубой', hex: '#9ab1c8' },
  { id: 'amber', label: 'Янтарный', hex: '#d29e52' },
  { id: 'hazel', label: 'Ореховый', hex: '#9a7f56' },
  { id: 'dark', label: 'Тёмно-карий', hex: '#543c2c' },
];

export const TOP_COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'orig', label: 'Исходный', hex: '#ffffff' },
  { id: 'sapphire', label: 'Сапфир', hex: '#4a6bb5' },
  { id: 'champagne', label: 'Шампань', hex: '#e8d5b0' },
  { id: 'graphite', label: 'Графит', hex: '#636c7e' },
  { id: 'plum', label: 'Сливовый', hex: '#8b5c7d' },
  { id: 'bronze', label: 'Бронза', hex: '#b68d60' },
];

export const TROUSER_COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'orig', label: 'Исходный', hex: '#ffffff' },
  { id: 'midnight', label: 'Чёрный', hex: '#3a3f4b' },
  { id: 'navy', label: 'Тёмно-синий', hex: '#3b4f7d' },
  { id: 'taupe', label: 'Тауп', hex: '#a89680' },
  { id: 'pearl', label: 'Молочный', hex: '#ebe6dc' },
  { id: 'slate', label: 'Серый', hex: '#767d8a' },
];

export const SHOE_COLOR_SWATCHES: ColorSwatch[] = [
  { id: 'orig', label: 'Исходный', hex: '#ffffff' },
  { id: 'black', label: 'Чёрный', hex: '#2a2d36' },
  { id: 'ivory', label: 'Слоновая кость', hex: '#ede8de' },
  { id: 'gold', label: 'Золото', hex: '#d9b55d' },
  { id: 'bronze', label: 'Бронза', hex: '#8e623f' },
  { id: 'navy', label: 'Сапфир', hex: '#2c4173' },
];

export const EXPRESSION_PRESETS: ExpressionPreset[] = [
  { id: 'neutral', label: 'Спокойное', weights: {} },
  {
    id: 'soft_smile',
    label: 'Лёгкая улыбка',
    weights: { mouthSmileLeft: 0.42, mouthSmileRight: 0.42, cheekSquintLeft: 0.18, cheekSquintRight: 0.18, browInnerUp: 0.12 },
  },
  {
    id: 'bright_smile',
    label: 'Улыбка',
    weights: { mouthSmileLeft: 0.85, mouthSmileRight: 0.85, cheekSquintLeft: 0.55, cheekSquintRight: 0.55, eyeSquintLeft: 0.28, eyeSquintRight: 0.28, jawOpen: 0.16 },
  },
  {
    id: 'laugh',
    label: 'Смех',
    weights: { mouthSmileLeft: 0.95, mouthSmileRight: 0.95, cheekSquintLeft: 0.8, cheekSquintRight: 0.8, eyeSquintLeft: 0.65, eyeSquintRight: 0.65, jawOpen: 0.52, browOuterUpLeft: 0.22, browOuterUpRight: 0.22 },
  },
  {
    id: 'wink',
    label: 'Подмигивание',
    weights: { eyeBlinkLeft: 0.96, mouthSmileLeft: 0.62, mouthSmileRight: 0.28, cheekSquintLeft: 0.45, browOuterUpRight: 0.42 },
  },
  {
    id: 'surprised',
    label: 'Удивление',
    weights: { browInnerUp: 0.85, browOuterUpLeft: 0.78, browOuterUpRight: 0.78, eyeWideLeft: 0.72, eyeWideRight: 0.72, jawOpen: 0.42, mouthFunnel: 0.18 },
  },
  {
    id: 'confident',
    label: 'Уверенность',
    weights: { browDownLeft: 0.24, browDownRight: 0.24, eyeSquintLeft: 0.22, eyeSquintRight: 0.22, mouthSmileLeft: 0.3, mouthSmileRight: 0.38, mouthPressLeft: 0.15, mouthPressRight: 0.15 },
  },
  {
    id: 'pensive',
    label: 'Задумчивость',
    weights: { browInnerUp: 0.45, browDownLeft: 0.18, browDownRight: 0.18, eyeLookUpLeft: 0.38, eyeLookUpRight: 0.38, mouthPucker: 0.25 },
  },
];

export const ANIMATION_LABELS: Record<string, string> = {
  Idle: 'Спокойная стойка',
  Walk: 'Походка',
  Wave: 'Приветствие',
  Talk: 'Разговор',
  Confident: 'Уверенная поза',
  Argue: 'Эмоциональный жест',
  Cheer: 'Восторг',
  Laugh: 'Смех',
  Drink: 'С бокалом / кофе',
  Clap: 'Аплодисменты',
  Think: 'Раздумье',
  Shrug: 'Пожатие плеч',
  Phone: 'С телефоном',
};

export const CAMERA_PRESETS: { id: AvatarCameraPreset; label: string }[] = [
  { id: 'full', label: 'Полный рост' },
  { id: 'portrait', label: 'Портрет' },
  { id: 'threeQuarter', label: '3/4' },
  { id: 'back', label: 'Спина' },
];

export const DEFAULT_FACE_SLIDERS: FaceSliders = {
  smile: 0,
  browRaise: 0,
  browFurrow: 0,
  squint: 0,
  eyeWide: 0,
  gazeX: 0,
  gazeY: 0,
  mouthOpen: 0,
  cheekPuff: 0,
  noseLift: 0,
  lipFullness: 0,
  jawForward: 0,
  headScale: 1,
  jawWidth: 1,
};

export const DEFAULT_BODY_PROPORTIONS: BodyProportions = {
  heightCm: 170,
  weight: 1,
  neck: 1,
  shoulders: 1,
  chest: 1,
  waist: 1,
  hips: 1,
  upperArms: 1,
  forearms: 1,
  hands: 1,
  thighs: 1,
  calves: 1,
  legLength: 1,
  feet: 1,
};

export const DEFAULT_AVATAR_LAB_STATE: AvatarLabState = {
  modelId: 'sophia',
  customModelName: '',
  outfit: 'original',
  topColor: '#ffffff',
  trouserColor: '#ffffff',
  shoeColor: '#ffffff',
  skinColor: '#ffffff',
  hairColor: '#ffffff',
  eyeColor: '#ffffff',
  expressionId: 'soft_smile',
  faceSliders: { ...DEFAULT_FACE_SLIDERS },
  body: { ...DEFAULT_BODY_PROPORTIONS },
  animationName: 'Idle',
  animationPlaying: true,
  animationSpeed: 1,
  interactiveBones: false,
  selectedBoneSlot: 'head',
  autoBlink: true,
  turntable: false,
};

export function getModelMeta(modelId: string, customName = ''): AvatarModelMeta {
  if (modelId === 'custom') {
    return {
      id: 'custom',
      label: customName || 'Свой GLB',
      subtitle: 'Локально загруженная модель',
      family: 'custom',
      license: 'Local',
      sizeMb: 0,
      version: 'local',
      hasAnimations: true,
      hasOutfits: false,
      morphCount: 0,
    };
  }
  return AVATAR_MODELS.find((m) => m.id === modelId) ?? AVATAR_MODELS[0];
}

function safeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function loadAvatarLabState(): AvatarLabState {
  if (typeof window === 'undefined') return DEFAULT_AVATAR_LAB_STATE;
  try {
    const raw = window.localStorage.getItem(AVATAR_LAB_STORAGE_KEY);
    if (!raw) return DEFAULT_AVATAR_LAB_STATE;
    const parsed = JSON.parse(raw) as Partial<AvatarLabState>;
    const modelId = AVATAR_MODELS.some((m) => m.id === parsed.modelId)
      ? (parsed.modelId as string)
      : DEFAULT_AVATAR_LAB_STATE.modelId;
    const fs = (parsed.faceSliders ?? {}) as Partial<FaceSliders>;
    const bp = (parsed.body ?? {}) as Partial<BodyProportions>;

    return {
      modelId,
      customModelName: '',
      outfit: OUTFIT_OPTIONS.some((o) => o.id === parsed.outfit)
        ? (parsed.outfit as AvatarOutfitId)
        : 'original',
      topColor: safeHex(parsed.topColor, '#ffffff'),
      trouserColor: safeHex(parsed.trouserColor, '#ffffff'),
      shoeColor: safeHex(parsed.shoeColor, '#ffffff'),
      skinColor: safeHex(parsed.skinColor, '#ffffff'),
      hairColor: safeHex(parsed.hairColor, '#ffffff'),
      eyeColor: safeHex(parsed.eyeColor, '#ffffff'),
      expressionId: EXPRESSION_PRESETS.some((e) => e.id === parsed.expressionId)
        ? (parsed.expressionId as string)
        : 'soft_smile',
      faceSliders: {
        smile: clamp(fs.smile, 0, 1, 0),
        browRaise: clamp(fs.browRaise, 0, 1, 0),
        browFurrow: clamp(fs.browFurrow, 0, 1, 0),
        squint: clamp(fs.squint, 0, 1, 0),
        eyeWide: clamp(fs.eyeWide, 0, 1, 0),
        gazeX: clamp(fs.gazeX, -1, 1, 0),
        gazeY: clamp(fs.gazeY, -1, 1, 0),
        mouthOpen: clamp(fs.mouthOpen, 0, 1, 0),
        cheekPuff: clamp(fs.cheekPuff, 0, 1, 0),
        noseLift: clamp(fs.noseLift, 0, 1, 0),
        lipFullness: clamp(fs.lipFullness, 0, 1, 0),
        jawForward: clamp(fs.jawForward, 0, 1, 0),
        headScale: clamp(fs.headScale, 0.85, 1.18, 1),
        jawWidth: clamp(fs.jawWidth, 0.86, 1.18, 1),
      },
      body: {
        heightCm: Math.round(clamp(bp.heightCm, 155, 190, 170)),
        weight: clamp(bp.weight, 0.82, 1.28, 1),
        neck: clamp(bp.neck, 0.82, 1.22, 1),
        shoulders: clamp(bp.shoulders, 0.85, 1.22, 1),
        chest: clamp(bp.chest, 0.82, 1.3, 1),
        waist: clamp(bp.waist, 0.76, 1.32, 1),
        hips: clamp(bp.hips, 0.82, 1.32, 1),
        upperArms: clamp(bp.upperArms, 0.82, 1.28, 1),
        forearms: clamp(bp.forearms, 0.82, 1.24, 1),
        hands: clamp(bp.hands, 0.82, 1.24, 1),
        thighs: clamp(bp.thighs, 0.82, 1.32, 1),
        calves: clamp(bp.calves, 0.82, 1.28, 1),
        legLength: clamp(bp.legLength, 0.88, 1.14, 1),
        feet: clamp(bp.feet, 0.85, 1.2, 1),
      },
      animationName: typeof parsed.animationName === 'string' && parsed.animationName ? parsed.animationName : 'Idle',
      animationPlaying: typeof parsed.animationPlaying === 'boolean' ? parsed.animationPlaying : true,
      animationSpeed: clamp(parsed.animationSpeed, 0.25, 2, 1),
      interactiveBones: false,
      selectedBoneSlot: 'head',
      autoBlink: typeof parsed.autoBlink === 'boolean' ? parsed.autoBlink : true,
      turntable: typeof parsed.turntable === 'boolean' ? parsed.turntable : false,
    };
  } catch {
    return DEFAULT_AVATAR_LAB_STATE;
  }
}

export function saveAvatarLabState(state: AvatarLabState): void {
  if (typeof window === 'undefined') return;
  try {
    const toStore = { ...state, interactiveBones: false };
    window.localStorage.setItem(AVATAR_LAB_STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore quota errors
  }
}
