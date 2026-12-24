export interface BeautyIntakeAnswers {
  photoChecklist: {
    frontFace: boolean;
    daylight: boolean;
    noFilters: boolean;
    neutralWhiteBalance: boolean;
  };
  hair: {
    density: string;
    texture: string;
    naturalStyling: string;
  };
  skin: {
    tightness: string;
    oilShine: string;
    sensitivity: string;
    acneOrPigmentation: string;
    allergiesOrTreatment: string;
  };
}

export interface BeautyHairShade {
  name: string;
  swatchHex: string;
  effect: string;
}

export interface BeautyHairCaution {
  group: string;
  reason: string;
}

export interface BeautyHaircutOption {
  lengthGroup: string;
  title: string;
  endPoint: string;
  rootVolume: string;
  layersPartingBangs: string;
}

export interface BeautyPalette {
  mood: string;
  lipstick: string;
  lipstickHex: string;
  blush: string;
  blushHex: string;
  eyeshadow: string;
  eyeshadowHex: string;
}

export interface BeautyPhotoAngle {
  title: string;
  shotType: string;
  phoneHeight: string;
  windowLight: string;
  chinPosition: string;
  distance: string;
}

export interface BeautySummaryRow {
  task: string;
  recommendation: string;
  whyFits: string;
  checkInPerson: string;
}

export interface BeautyAnalysisReport {
  photoCheck: {
    suitable: boolean;
    verdict: string;
    retakeTips: string[];
  };
  baseline: {
    faceShape: string;
    hairColor: string;
    eyeColor: string;
    contrastLevel: string;
    undertone: string;
    undertoneConfidence: 'высокая' | 'средняя' | 'низкая';
    cannotDetermine: string[];
  };
  hairColor: {
    recommended: BeautyHairShade[];
    caution: BeautyHairCaution[];
    coloristNote: string;
  };
  haircut: {
    options: BeautyHaircutOption[];
    clarifyingQuestions: string[];
  };
  browsAndMakeup: {
    browShape: string;
    blushPlacement: string;
    dayPalette: BeautyPalette;
    eveningPalette: BeautyPalette;
    noBrandsNote: string;
  };
  basicCare: {
    questions: string[];
    routine: {
      cleansing: string;
      hydration: string;
      spf: string;
    };
    patchTestNote: string;
    dermatologistNote: string;
  };
  photoLightAndAngles: {
    angles: BeautyPhotoAngle[];
  };
  summaryTable: BeautySummaryRow[];
}

export interface BeautyReportRecord {
  id: string;
  userId: string;
  title: string;
  selfieUrl: string;
  posterImageUrl: string;
  intakeAnswers: BeautyIntakeAnswers;
  reportData: BeautyAnalysisReport;
  source: 'protalk' | 'preview';
  aspectRatio: string;
  createdAt: string;
}
