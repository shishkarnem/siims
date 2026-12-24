import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, History, Loader2, PlusCircle } from 'lucide-react';
import type { BeautyIntakeAnswers, BeautyReportRecord } from '../../types/beauty';
import type { WardrobeItem } from '../../types/wardrobe';
import { useAuth } from '../../context/AuthContext';
import { workspaceApi } from '../../services/workspaceApi';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';
import { BeautyIntakeForm } from './BeautyIntakeForm';
import { BeautyReportView } from './BeautyReportView';

interface BeautyStudioPanelProps {
  portraits: WardrobeItem[];
  defaultSelfieUrl: string;
  onApplyToTryOn: (patch: { makeupNote?: string; hairstyleNote?: string }) => void;
}

export function BeautyStudioPanel({
  portraits,
  defaultSelfieUrl,
  onApplyToTryOn,
}: BeautyStudioPanelProps) {
  const { user, syncEconomy } = useAuth();
  const [reports, setReports] = useState<BeautyReportRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [mode, setMode] = useState<'create' | 'view'>('create');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [generatingPoster, setGeneratingPoster] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await workspaceApi.listBeautyReports();
      setReports(res.reports);
      syncEconomy(res.balanceIirki);
      if (res.reports.length > 0) {
        setSelectedId((prev) => prev || res.reports[0].id);
        setMode('view');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить историю бьюти-паспортов.');
    } finally {
      setLoading(false);
    }
  }, [syncEconomy]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const activeReport = reports.find((item) => item.id === selectedId) ?? reports[0] ?? null;

  const handleSubmit = async (payload: {
    title: string;
    selfieUrl: string;
    withPoster: boolean;
    aspectRatio: string;
    intakeAnswers: BeautyIntakeAnswers;
  }) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await workspaceApi.runBeautyAnalysis(payload);
      setReports((prev) => [res.report, ...prev]);
      setSelectedId(res.report.id);
      setMode('view');
      syncEconomy(res.balanceIirki);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать паспорт визуального стиля.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGeneratePoster = async (aspectRatio: string) => {
    if (!activeReport) return;
    setError('');
    setGeneratingPoster(true);
    try {
      const res = await workspaceApi.generateBeautyPoster(activeReport.id, aspectRatio);
      setReports((prev) => prev.map((r) => (r.id === res.report.id ? res.report : r)));
      syncEconomy(res.balanceIirki);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сгенерировать постер-паспорт.');
    } finally {
      setGeneratingPoster(false);
    }
  };

  const handleDelete = async () => {
    if (!activeReport) return;
    setError('');
    setDeleting(true);
    try {
      await workspaceApi.deleteBeautyReport(activeReport.id);
      setReports((prev) => {
        const next = prev.filter((r) => r.id !== activeReport.id);
        if (next.length > 0) {
          setSelectedId(next[0].id);
        } else {
          setSelectedId('');
          setMode('create');
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить паспорт.');
    } finally {
      setDeleting(false);
    }
  };

  const historyOptions = reports.map((r) => ({
    value: r.id,
    label: `${r.title} · ${formatRussianDate(r.createdAt)}`,
  }));

  return (
    <div className="flex flex-col gap-5 md:gap-6 min-w-0">
      <GlassCard variant="white" ornamentSize="md" className="flat-on-mobile max-md:p-4 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <h2 className="font-display text-[20px] sm:text-[24px] font-bold text-gold-gradient leading-tight">
              Паспорт визуального стиля · 10 ИИрок
            </h2>
            <p className="text-[14px] text-white leading-relaxed">
              Бережный разбор по 6 направлениям: исходные данные, цвет волос, стрижка, брови и макияж, базовый уход и схемы света. Любой оттенок и палитру можно перенести прямо в примерочную.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <GoldButton
              variant={mode === 'create' ? 'solid' : 'gold-outline'}
              onClick={() => {
                setError('');
                setMode('create');
              }}
              className="w-full sm:w-auto"
            >
              <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Новый разбор</span>
            </GoldButton>
            {reports.length > 0 && (
              <GoldButton
                variant={mode === 'view' ? 'solid' : 'white-outline'}
                onClick={() => {
                  setError('');
                  setMode('view');
                }}
                className="w-full sm:w-auto"
              >
                <History className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Мои паспорта ({reports.length})</span>
              </GoldButton>
            )}
          </div>
        </div>

        {reports.length > 0 && mode === 'view' && (
          <div className="pt-2 border-t border-white/25 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-[14px] font-semibold text-amber-200 shrink-0">
              Выбранный паспорт:
            </span>
            <div className="flex-1 min-w-0">
              <GlassDropdown
                label="Выбранный паспорт"
                value={activeReport?.id ?? ''}
                options={historyOptions}
                onChange={(id) => {
                  setSelectedId(id);
                  setMode('view');
                }}
              />
            </div>
          </div>
        )}
      </GlassCard>

      {error && (
        <GlassCard variant="gold" className="flex items-start gap-3 max-md:p-4">
          <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[15px] text-white break-words">{error}</p>
        </GlassCard>
      )}

      {loading ? (
        <GlassCard variant="white" className="flex items-center justify-center gap-3 py-10">
          <Loader2 className="w-5 h-5 text-amber-200 animate-spin" aria-hidden="true" />
          <p className="text-[15px] text-white">Загружаем ваши бьюти-паспорта...</p>
        </GlassCard>
      ) : mode === 'view' && activeReport ? (
        <BeautyReportView
          record={activeReport}
          generatingPoster={generatingPoster}
          deleting={deleting}
          onGeneratePoster={handleGeneratePoster}
          onDelete={handleDelete}
          onApplyToTryOn={onApplyToTryOn}
        />
      ) : (
        <BeautyIntakeForm
          portraits={portraits}
          defaultSelfieUrl={defaultSelfieUrl}
          balanceIirki={user?.balanceIirki ?? 0}
          submitting={submitting}
          onSubmit={handleSubmit}
          onError={setError}
        />
      )}
    </div>
  );
}
