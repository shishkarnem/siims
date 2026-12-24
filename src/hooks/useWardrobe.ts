import { useCallback, useEffect, useState } from 'react';
import { workspaceApi } from '../services/workspaceApi';
import { useAuth } from '../context/AuthContext';
import type { CreateWardrobePayload, WardrobeItem } from '../types/wardrobe';

export function useWardrobe(enabled: boolean) {
  const { syncEconomy } = useAuth();
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await workspaceApi.listWardrobe();
      setItems(res.items);
      syncEconomy(undefined, res.dailyUsage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить гардероб.');
    } finally {
      setLoading(false);
    }
  }, [enabled, syncEconomy]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const addItem = useCallback(
    async (payload: CreateWardrobePayload) => {
      const res = await workspaceApi.createWardrobeItem(payload);
      setItems((prev) => [res.item, ...prev]);
      syncEconomy(res.balanceIirki, res.dailyUsage);
      if (res.recognitionError) {
        setError(`Вещь сохранена, но распознавание не выполнено (ИИрка возвращена): ${res.recognitionError}`);
      }
      return res.item;
    },
    [syncEconomy]
  );

  const updateItem = useCallback(
    async (
      id: string,
      payload: Partial<Pick<WardrobeItem, 'title' | 'category' | 'color' | 'season' | 'brand' | 'aiDescription'>>
    ) => {
      const res = await workspaceApi.updateWardrobeItem(id, payload);
      setItems((prev) => prev.map((i) => (i.id === id ? res.item : i)));
      return res.item;
    },
    []
  );

  const recognizeItem = useCallback(
    async (id: string) => {
      const res = await workspaceApi.recognizeWardrobeItem(id);
      setItems((prev) => prev.map((i) => (i.id === id ? res.item : i)));
      syncEconomy(res.balanceIirki, res.dailyUsage);
      return res.item;
    },
    [syncEconomy]
  );

  const deleteItem = useCallback(async (id: string) => {
    await workspaceApi.deleteWardrobeItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  return {
    items,
    loading,
    error,
    reload,
    addItem,
    updateItem,
    recognizeItem,
    deleteItem,
  };
}
