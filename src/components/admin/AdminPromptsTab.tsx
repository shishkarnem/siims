import { useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { adminApi, type AdminPrompt } from '../../services/adminApi';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';

interface AdminPromptsTabProps {
  prompts: AdminPrompt[];
  onReload: () => Promise<void>;
}

export function AdminPromptsTab({ prompts, onReload }: AdminPromptsTabProps) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('general');
  const [template, setTemplate] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleEditSelect = (prompt: AdminPrompt) => {
    setSlug(prompt.slug);
    setTitle(prompt.title);
    setCategory(prompt.category);
    setTemplate(prompt.promptTemplate);
    setNotice('');
    setError('');
  };

  const handleClear = () => {
    setSlug('');
    setTitle('');
    setCategory('general');
    setTemplate('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await adminApi.savePrompt({ slug, title, category, promptTemplate: template });
      await onReload();
      setNotice(`Промпт «${slug}» сохранен в таблице siims_prompts.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить промпт.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (targetSlug: string) => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      await adminApi.deletePrompt(targetSlug);
      await onReload();
      if (slug === targetSlug) handleClear();
      setNotice(`Промпт «${targetSlug}» удален.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить промпт.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[20px] font-bold text-gold-gradient">
            Промпты в БД
          </h2>
          <GoldButton variant="white-outline" onClick={handleClear}>
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Новый</span>
          </GoldButton>
        </div>

        {prompts.map((p) => (
          <GlassCard key={p.slug} variant={slug === p.slug ? 'gold' : 'white'} className="flex flex-col gap-2.5">
            <div className="min-w-0">
              <p className="font-display text-[16px] font-semibold text-gold-gradient break-words">
                {p.title}
              </p>
              <p className="text-[14px] text-amber-200 break-all">
                {p.slug} · {p.category}
              </p>
              <p className="mt-1 text-[14px] text-white line-clamp-3 break-words">
                {p.promptTemplate}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <GoldButton variant="gold-outline" onClick={() => handleEditSelect(p)}>
                Изменить
              </GoldButton>
              <GoldButton variant="white-outline" onClick={() => void handleDelete(p.slug)} disabled={busy}>
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Удалить</span>
              </GoldButton>
            </div>
          </GlassCard>
        ))}
      </div>

      <div className="lg:col-span-7">
        <GlassCard variant="gold" className="flex flex-col gap-4">
          <h3 className="font-display text-[20px] font-bold text-gold-gradient">
            Редактор шаблона
          </h3>
          <p className="text-[14px] text-white leading-relaxed">
            Используйте подстановки в двойных фигурных скобках: {'{{title}}'}, {'{{category}}'}, {'{{imageUrl}}'}, {'{{occasion}}'}, {'{{items}}'}, {'{{makeupNote}}'}, {'{{hairstyleNote}}'}, {'{{wardrobe}}'}, {'{{message}}'}.
          </p>

          {error && (
            <div className="gold-border-frame rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
              <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="liquid-glass-white rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
              <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="flex flex-col gap-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1.5 text-[14px] text-white">
                <span>Slug (латиница)</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="stylist_assistant"
                  className="min-h-[46px] px-4 rounded-none input-glass text-[14px]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[14px] text-white">
                <span>Категория</span>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="assistant / recognition / studio"
                  className="min-h-[46px] px-4 rounded-none input-glass text-[14px]"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5 text-[14px] text-white">
              <span>Название промпта</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Персональный ИИ-стилист"
                className="min-h-[46px] px-4 rounded-none input-glass text-[14px]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-[14px] text-white">
              <span>Текст шаблона</span>
              <textarea
                rows={7}
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                placeholder="Введите системный промпт..."
                className="p-4 rounded-none input-glass text-[14px] leading-relaxed"
              />
            </label>

            <GoldButton type="submit" variant="solid" disabled={busy}>
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Сохранить в siims_prompts</span>
            </GoldButton>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
