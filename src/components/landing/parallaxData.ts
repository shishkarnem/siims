/**
 * Pure cloud-backed metadata & callout coordinates for the 4-state live try-on runway.
 * Zero local image imports — every URL is loaded from ProTalk Cloud Storage via useAssets().
 */

/** Color-matched ambient gradient + soft vignette for the base look */
export const BASE_BACKDROP_GRADIENT =
  'radial-gradient(ellipse 56% 72% at 50% 48%, rgba(16, 134, 206, 0.54) 0%, rgba(4, 70, 120, 0.34) 48%, rgba(1, 20, 38, 0.78) 100%)';

export interface LookCallout {
  id: 'hair' | 'dress' | 'accessories' | 'shoes';
  category: string;
  label: string;
  mobileLabel: string;
  note: string;
  /** Target point inside the unified 825×2048 model PNG (percent) */
  anchorX: number;
  anchorY: number;
  /** Vertical slot on the desktop right callout column (percent of model box height) */
  labelY: number;
  /** Side placement on mobile viewports so callouts NEVER cover the model */
  mobileSide: 'left' | 'right';
  mobileRow: 'top' | 'bottom';
}

export interface StyledLookSpec {
  id: 'champagne' | 'sapphire' | 'evening';
  index: string;
  shortLabel: string;
  title: string;
  occasion: string;
  description: string;
  hairAndMakeup: string;
  alt: string;
  modelKey: 'parallaxModelChampagne' | 'parallaxModelSapphire' | 'parallaxModelEvening';
  dressKey: 'parallaxDressChampagne' | 'parallaxDressSapphire' | 'parallaxDressEvening';
  dressPlacement: { left: string; top: string; width: string; height: string };
  interiorKey: 'interiorChampagne' | 'interiorSapphire' | 'interiorEvening';
  backdropGradient: string;
  callouts: LookCallout[];
  enterFrom: { x: number; y: number; rotate: number; scale: number };
  exitTo: { x: number; y: number; rotate: number; scale: number };
  /**
   * 6-point scroll timeline across 0..1 track:
   * [flyInStart, snapStart, snapFull, holdEnd, unsnapEnd, flyOutEnd]
   */
  timeline: [number, number, number, number, number, number];
}

export const STYLED_LOOKS: StyledLookSpec[] = [
  {
    id: 'champagne',
    index: '01',
    shortLabel: 'Жаккард',
    title: 'Дневной люкс · Шампань',
    occasion: 'Встреча · Бранч',
    description:
      'Платье-жаккард миди прилетает справа и сменяет образ целиком: низкий пучок, серьги-кольца, мини-сумка айвори и бежевые слингбэки.',
    hairAndMakeup: 'Низкий мягкий пучок · Свежий нюд',
    alt: 'Модель в жаккардовом платье шампань с пучком, мини-сумкой и туфлями слингбэк',
    modelKey: 'parallaxModelChampagne',
    dressKey: 'parallaxDressChampagne',
    dressPlacement: { left: '-32.81%', top: '-2.62%', width: '177.26%', height: '95.12%' },
    interiorKey: 'interiorChampagne',
    backdropGradient:
      'radial-gradient(ellipse 58% 74% at 50% 48%, rgba(196, 152, 86, 0.42) 0%, rgba(78, 86, 102, 0.36) 44%, rgba(2, 22, 42, 0.90) 100%)',
    callouts: [
      {
        id: 'hair',
        category: 'Причёска',
        label: 'Низкий мягкий пучок',
        mobileLabel: 'Пучок',
        note: 'Открывает шею и серьги-кольца, задаёт дневную собранность.',
        anchorX: 69,
        anchorY: 6.5,
        labelY: 3,
        mobileSide: 'left',
        mobileRow: 'top',
      },
      {
        id: 'dress',
        category: 'Одежда',
        label: 'Жаккард миди на запах',
        mobileLabel: 'Жаккард миди',
        note: 'Акцент на талии, уместно для бранча, встреч и бутика.',
        anchorX: 60,
        anchorY: 36,
        labelY: 30,
        mobileSide: 'right',
        mobileRow: 'top',
      },
      {
        id: 'accessories',
        category: 'Аксессуары',
        label: 'Сумка айвори и золото',
        mobileLabel: 'Сумка айвори',
        note: 'Светлая фактура освежает тёплый оттенок ткани шампань.',
        anchorX: 84,
        anchorY: 55,
        labelY: 55,
        mobileSide: 'left',
        mobileRow: 'bottom',
      },
      {
        id: 'shoes',
        category: 'Обувь',
        label: 'Бежевые слингбэки',
        mobileLabel: 'Слингбэки',
        note: 'Визуально вытягивают силуэт и комфортны на весь день.',
        anchorX: 60,
        anchorY: 94,
        labelY: 80,
        mobileSide: 'right',
        mobileRow: 'bottom',
      },
    ],
    enterFrom: { x: 400, y: -24, rotate: 9, scale: 0.8 },
    exitTo: { x: -380, y: -30, rotate: -9, scale: 0.78 },
    timeline: [0.15, 0.23, 0.26, 0.39, 0.42, 0.45],
  },
  {
    id: 'sapphire',
    index: '02',
    shortLabel: 'Сапфир',
    title: 'Деловой стиль · Сапфир',
    occasion: 'Переговоры · Город',
    description:
      'Двубортное пальто-платье вылетает слева и точно садится на фигуру вместе с гладкой укладкой, замшевыми лодочками, часами и клатчем.',
    hairAndMakeup: 'Гладкая прямая укладка · Чёткий тон',
    alt: 'Модель в сапфировом пальто-платье с прямыми волосами, клатчем и тёмно-синими лодочками',
    modelKey: 'parallaxModelSapphire',
    dressKey: 'parallaxDressSapphire',
    dressPlacement: { left: '-33.67%', top: '-1.60%', width: '178.67%', height: '91.62%' },
    interiorKey: 'interiorSapphire',
    backdropGradient:
      'radial-gradient(ellipse 56% 72% at 50% 48%, rgba(30, 104, 184, 0.56) 0%, rgba(10, 48, 98, 0.48) 46%, rgba(1, 16, 36, 0.92) 100%)',
    callouts: [
      {
        id: 'hair',
        category: 'Причёска',
        label: 'Гладкая укладка',
        mobileLabel: 'Гладкий стайл',
        note: 'Подчёркивает чёткий крой воротника и деловой характер.',
        anchorX: 70.5,
        anchorY: 7.5,
        labelY: 3,
        mobileSide: 'left',
        mobileRow: 'top',
      },
      {
        id: 'dress',
        category: 'Одежда',
        label: 'Пальто-платье сапфир',
        mobileLabel: 'Пальто-платье',
        note: 'Строгий двубортный фасон для переговоров и презентаций.',
        anchorX: 60,
        anchorY: 38,
        labelY: 30,
        mobileSide: 'right',
        mobileRow: 'top',
      },
      {
        id: 'accessories',
        category: 'Аксессуары',
        label: 'Клатч и золотые часы',
        mobileLabel: 'Клатч и часы',
        note: 'Поддерживают золотые пуговицы и статусную геометрию.',
        anchorX: 83,
        anchorY: 53,
        labelY: 55,
        mobileSide: 'left',
        mobileRow: 'bottom',
      },
      {
        id: 'shoes',
        category: 'Обувь',
        label: 'Замшевые лодочки в тон',
        mobileLabel: 'Лодочки',
        note: 'Монохромная линия ног делает образ выше и собраннее.',
        anchorX: 59,
        anchorY: 94,
        labelY: 80,
        mobileSide: 'right',
        mobileRow: 'bottom',
      },
    ],
    enterFrom: { x: -400, y: -24, rotate: -9, scale: 0.8 },
    exitTo: { x: 380, y: -30, rotate: 9, scale: 0.78 },
    timeline: [0.41, 0.49, 0.52, 0.66, 0.69, 0.72],
  },
  {
    id: 'evening',
    index: '03',
    shortLabel: 'Вечер',
    title: 'Вечерний салон · Золото',
    occasion: 'Премьера · Приём',
    description:
      'Сапфировое вечернее платье с русской золотой вышивкой поднимается снизу и преображает ИИрку в торжественный образ с босоножками и волнами.',
    hairAndMakeup: 'Голливудские волны · Вечерний макияж',
    alt: 'Модель в вечернем сапфировом платье с золотой вышивкой, голливудской волной, клатчем и босоножками',
    modelKey: 'parallaxModelEvening',
    dressKey: 'parallaxDressEvening',
    dressPlacement: { left: '-42.17%', top: '-5.47%', width: '198.63%', height: '105.54%' },
    interiorKey: 'interiorEvening',
    backdropGradient:
      'radial-gradient(ellipse 58% 74% at 50% 46%, rgba(212, 162, 52, 0.36) 0%, rgba(24, 58, 128, 0.52) 42%, rgba(1, 12, 30, 0.94) 100%)',
    callouts: [
      {
        id: 'hair',
        category: 'Причёска',
        label: 'Голливудские волны',
        mobileLabel: 'Волны',
        note: 'Мягкий объём балансирует открытые плечи и вырез.',
        anchorX: 73,
        anchorY: 11.5,
        labelY: 3.2,
        mobileSide: 'left',
        mobileRow: 'top',
      },
      {
        id: 'dress',
        category: 'Одежда',
        label: 'Атлас с золотой вышивкой',
        mobileLabel: 'Атлас в пол',
        note: 'Длина в пол и филигрань — для оперы, приёма и гала-вечера.',
        anchorX: 59,
        anchorY: 36,
        labelY: 30,
        mobileSide: 'right',
        mobileRow: 'top',
      },
      {
        id: 'accessories',
        category: 'Аксессуары',
        label: 'Минодьер и серьги-люстры',
        mobileLabel: 'Минодьер',
        note: 'Матовое золото дублирует орнамент на талии и бретелях.',
        anchorX: 82,
        anchorY: 51,
        labelY: 55,
        mobileSide: 'left',
        mobileRow: 'bottom',
      },
      {
        id: 'shoes',
        category: 'Обувь',
        label: 'Золотые босоножки',
        mobileLabel: 'Босоножки',
        note: 'Тонкие ремешки завершают торжественный силуэт в пол.',
        anchorX: 58,
        anchorY: 94,
        labelY: 80,
        mobileSide: 'right',
        mobileRow: 'bottom',
      },
    ],
    enterFrom: { x: 0, y: 360, rotate: 0, scale: 0.84 },
    exitTo: { x: 0, y: 0, rotate: 0, scale: 1 },
    timeline: [0.68, 0.77, 0.80, 1.05, 1.10, 1.15],
  },
];
