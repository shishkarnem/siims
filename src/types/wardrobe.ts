export type WardrobeCategory =
  | 'portrait'
  | 'outerwear'
  | 'tops'
  | 'bottoms'
  | 'dresses'
  | 'shoes'
  | 'accessories'
  | 'makeup'
  | 'hairstyle';

export interface WardrobeItem {
  id: string;
  userId: string;
  title: string;
  category: WardrobeCategory;
  imageUrl: string;
  color: string;
  season: string;
  brand: string;
  aiDescription: string;
  aiTags: string[];
  recognitionSource: 'protalk' | 'preview';
  createdAt: string;
}

export interface CreateWardrobePayload {
  title: string;
  category: WardrobeCategory;
  imageUrl: string;
  color?: string;
  season?: string;
  brand?: string;
  autoRecognize?: boolean;
}
