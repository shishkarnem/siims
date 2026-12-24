import { useCallback, useEffect, useState } from 'react';
import { workspaceApi } from '../services/workspaceApi';
import { useAuth } from '../context/AuthContext';
import type { BananaCollageBlocks, GeneratedLook } from '../types/studio';

export interface GenerateLookInput {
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
}

export function useStudio(enabled: boolean) {
  const { syncEconomy } = useAuth();
  const [looks, setLooks] = useState<GeneratedLook[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!enabled) {
      setLooks([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await workspaceApi.listLooks();
      setLooks(res.looks);
      syncEconomy(res.balanceIirki, res.dailyUsage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить образы.');
    } finally {
      setLoading(false);
    }
  }, [enabled, syncEconomy]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const generateLook = useCallback(
    async (payload: GenerateLookInput) => {
      setGenerating(true);
      setError('');
      try {
        const res = await workspaceApi.generateLook(payload);
        setLooks((prev) => [res.look, ...prev]);
        syncEconomy(res.balanceIirki, res.dailyUsage);
        return res.look;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Ошибка генерации образа.';
        setError(message);
        throw err;
      } finally {
        setGenerating(false);
      }
    },
    [syncEconomy]
  );

  const deleteLook = useCallback(async (id: string) => {
    await workspaceApi.deleteLook(id);
    setLooks((prev) => prev.filter((l) => l.id !== id));
  }, []);

  return {
    looks,
    loading,
    generating,
    error,
    reload,
    generateLook,
    deleteLook,
  };
}
