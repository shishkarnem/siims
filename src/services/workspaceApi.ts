import { apiRequest } from './apiClient';
import type { DailyUsageSummary } from '../types/auth';
import type { CreateWardrobePayload, WardrobeItem } from '../types/wardrobe';
import type { BananaCollageBlocks, CollageSelection, GeneratedLook } from '../types/studio';
import type { BeautyIntakeAnswers, BeautyReportRecord } from '../types/beauty';

export interface UserGalleryItem {
  id: string;
  sourceType: 'wardrobe' | 'portrait' | 'look' | 'beauty_selfie' | 'beauty_poster';
  title: string;
  subtitle: string;
  url: string;
  createdAt: string;
  isPng: boolean;
}

export const workspaceApi = {
  listWardrobe(): Promise<{ items: WardrobeItem[]; dailyUsage?: DailyUsageSummary }> {
    return apiRequest('/api/wardrobe');
  },

  getUserGallery(): Promise<{ items: UserGalleryItem[] }> {
    return apiRequest('/api/wardrobe/gallery');
  },

  createWardrobeItem(payload: CreateWardrobePayload): Promise<{
    item: WardrobeItem;
    balanceIirki?: number;
    dailyUsage?: DailyUsageSummary;
    usedFree?: boolean;
    chargedAmount?: number;
    recognitionError?: string;
  }> {
    return apiRequest('/api/wardrobe', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateWardrobeItem(
    id: string,
    payload: Partial<Pick<WardrobeItem, 'title' | 'category' | 'color' | 'season' | 'brand' | 'aiDescription'>>
  ): Promise<{ item: WardrobeItem }> {
    return apiRequest(`/api/wardrobe/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  recognizeWardrobeItem(id: string): Promise<{
    item: WardrobeItem;
    balanceIirki?: number;
    dailyUsage?: DailyUsageSummary;
    usedFree?: boolean;
    chargedAmount?: number;
  }> {
    return apiRequest(`/api/wardrobe/${encodeURIComponent(id)}/recognize`, {
      method: 'POST',
    });
  },

  deleteWardrobeItem(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/wardrobe/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  listLooks(): Promise<{
    looks: GeneratedLook[];
    dailyUsage?: DailyUsageSummary;
    balanceIirki?: number;
  }> {
    return apiRequest('/api/studio/looks');
  },

  selectCollage(payload: { occasion: string; wish: string }): Promise<CollageSelection> {
    return apiRequest('/api/studio/select-collage', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generateLook(payload: {
    title: string;
    occasion: string;
    avatarUrl: string;
    itemIds: string[];
    makeupNote: string;
    hairstyleNote: string;
    model?: '829' | 'classic';
    aspectRatio?: string;
    background?: 'transparent' | 'opaque' | 'auto';
    outputFormat?: 'png' | 'jpg';
    accentStyle?: 'minimal' | 'gold_callouts' | 'magazine';
    collageBlocks?: BananaCollageBlocks;
  }): Promise<{
    look: GeneratedLook;
    balanceIirki?: number;
    dailyUsage?: DailyUsageSummary;
    usedFree?: boolean;
    chargedAmount?: number;
  }> {
    return apiRequest('/api/studio/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteLook(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/studio/looks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  askAssistant(
    message: string,
    guestChatId?: string
  ): Promise<{
    reply: string;
    source: 'protalk' | 'preview';
    chatId: string;
    balanceIirki?: number;
    chargedAmount?: number;
  }> {
    return apiRequest('/api/stylist/ask', {
      method: 'POST',
      body: JSON.stringify({ message, guestChatId }),
    });
  },

  listBeautyReports(): Promise<{ reports: BeautyReportRecord[]; balanceIirki: number }> {
    return apiRequest('/api/stylist/beauty-reports');
  },

  runBeautyAnalysis(payload: {
    title: string;
    selfieUrl: string;
    withPoster: boolean;
    aspectRatio: string;
    intakeAnswers: BeautyIntakeAnswers;
  }): Promise<{ report: BeautyReportRecord; balanceIirki: number; chargedAmount: number }> {
    return apiRequest('/api/stylist/beauty-analysis', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generateBeautyPoster(
    id: string,
    aspectRatio: string
  ): Promise<{ report: BeautyReportRecord; balanceIirki: number; chargedAmount: number }> {
    return apiRequest(`/api/stylist/beauty-reports/${encodeURIComponent(id)}/poster`, {
      method: 'POST',
      body: JSON.stringify({ aspectRatio }),
    });
  },

  deleteBeautyReport(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/stylist/beauty-reports/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
