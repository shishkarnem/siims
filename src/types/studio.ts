export const BANANA_ASPECT_RATIOS = [
  'auto',
  '1:1',
  '2:3',
  '3:2',
  '3:4',
  '4:3',
  '4:5',
  '5:4',
  '9:16',
  '16:9',
  '21:9',
  '1:4',
  '4:1',
  '1:8',
  '8:1',
] as const;

export type BananaAspectRatio = (typeof BANANA_ASPECT_RATIOS)[number];

export interface BananaCollageBlocks {
  fullLook: boolean;
  hairstyleProfile: boolean;
  makeupBlock: boolean;
  itemCallouts: boolean;
  beautyInfographic: boolean;
  posterTitle: boolean;
}

export interface CollageSelection {
  title: string;
  itemIds: string[];
  makeupNote: string;
  hairstyleNote: string;
  comment: string;
  source: 'protalk' | 'preview';
  balanceIirki: number;
  chargedAmount: number;
}

export interface GeneratedLook {
  id: string;
  userId: string;
  title: string;
  occasion: string;
  avatarUrl: string;
  itemIds: string[];
  makeupNote: string;
  hairstyleNote: string;
  resultImageUrl: string;
  stylistSummary: string;
  generationSource: 'protalk' | 'preview';
  aiModel?: string;
  aspectRatio?: string;
  backgroundMode?: string;
  outputFormat?: string;
  collageConfig?: Record<string, unknown>;
  taskId?: string;
  createdAt: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'protalk' | 'preview';
}

export type AppView = 'landing' | 'wardrobe' | 'studio' | 'profile';
