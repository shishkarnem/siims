import { useCallback, useEffect, useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import {
  adminApi,
  setAdminToken,
  type AdminAsset,
  type AdminBootstrapStatus,
  type AdminLogRow,
  type AdminPrompt,
  type AdminUserRow,
  type LogCostSummary,
  type LogFilterQuery,
} from '../services/adminApi';
import type { IntegrationStatus } from '../types/auth';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { AdminAssetsTab } from '../components/admin/AdminAssetsTab';
import { AdminPromptsTab } from '../components/admin/AdminPromptsTab';
import { AdminLogsTab } from '../components/admin/AdminLogsTab';
import { AdminUsersTab } from '../components/admin/AdminUsersTab';
import { AdminDbTab } from '../components/admin/database/AdminDbTab';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassDropdown } from '../components/ui/GlassDropdown';
import { GoldButton } from '../components/ui/GoldButton';

type AdminTab = 'db' | 'assets' | 'prompts' | 'logs' | 'users';

const TAB_OPTIONS: Array<{ value: AdminTab; label: string }> = [
  { value: 'db', label: 'База данных' },
  { value: 'assets', label: 'Галерея изображений' },
  { value: 'logs', label: 'Логи и расходы (₽)' },
  { value: 'users', label: 'Пользователи и ИИрки' },
  { value: 'prompts', label: 'Промпты и шаблоны' },
];

const EMPTY_SUMMARY: LogCostSummary = {
  count: 0,
  totalTokens: 0,
  totalRub: 0,
  avgRub: 0,
  errorCount: 0,
};

export function SystemAdminPage() {
  const [bootstrap, setBootstrap] = useState<AdminBootstrapStatus | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('db');
  const [stats, setStats] = useState({ users: 0, logs: 0, prompts: 0, assets: 0 });
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [assets, setAssets] = useState<AdminAsset[]>([]);
  const [prompts, setPrompts] = useState<AdminPrompt[]>([]);
  const [logs, setLogs] = useState<AdminLogRow[]>([]);
  const [logSummary, setLogSummary] = useState<LogCostSummary>(EMPTY_SUMMARY);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [error, setError] = useState('');

  const loadBootstrap = useCallback(async () => {
    try {
      const status = await adminApi.getBootstrapStatus();
      setBootstrap(status);
      setAuthenticated(status.authenticated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось подключиться к /api/admin.');
    }
  }, []);

  const loadLogs = useCallback(async (query: LogFilterQuery = { limit: 150 }) => {
    try {
      const logsRes = await adminApi.listLogs(query);
      setLogs(logsRes.logs);
      setLogSummary(logsRes.summary || EMPTY_SUMMARY);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки логов.');
    }
  }, []);

  const loadAllData = useCallback(async () => {
    try {
      const [overviewRes, assetsRes, promptsRes, logsRes, usersRes] = await Promise.all([
        adminApi.getOverview(),
        adminApi.listAssets(),
        adminApi.listPrompts(),
        adminApi.listLogs({ limit: 150 }),
        adminApi.listUsers(),
      ]);
      setStats(overviewRes.stats);
      setIntegrations(overviewRes.integrations);
      setAssets(assetsRes.assets);
      setPrompts(promptsRes.prompts);
      setLogs(logsRes.logs);
      setLogSummary(logsRes.summary || EMPTY_SUMMARY);
      setUsers(usersRes.users);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки данных панели.');
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (authenticated) {
      void loadAllData();
    }
  }, [authenticated, loadAllData]);

  const handleLogout = () => {
    setAdminToken(null);
    setAuthenticated(false);
    void loadBootstrap();
  };

  if (!bootstrap) {
    return (
      <section className="max-w-3xl mx-auto px-4 pt-12 pb-16">
        <GlassCard variant="gold" className="p-8 text-center">
          <p className="text-[15px] text-white">{error || 'Проверка доступа...'}</p>
        </GlassCard>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <AdminAuthGate
        status={bootstrap}
        onAuthenticated={() => {
          setAuthenticated(true);
          void loadBootstrap();
        }}
      />
    );
  }

  return (
    <section className="w-full px-3 sm:px-5 lg:px-6 pt-4 md:pt-5 pb-12 flex flex-col gap-4 md:gap-5">
      <GlassCard variant="gold" ornamentSize="lg" className="flex flex-col gap-4 max-md:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-[24px] sm:text-[30px] font-bold text-gold-gradient leading-tight">
              Системная панель Siims
            </h1>
            <p className="mt-1 text-[14px] text-white break-words">
              Режим БД: {integrations?.postgresMode || 'preview'} · Управление логами, расходами ₽, пользователями, ИИрками и промптами
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <GoldButton variant="gold-outline" onClick={() => void loadAllData()}>
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Обновить</span>
            </GoldButton>
            <GoldButton variant="white-outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Выйти</span>
            </GoldButton>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-amber-200/35">
          {[
            { label: 'Пользователей', value: stats.users },
            { label: 'Записей в logs', value: stats.logs },
            { label: 'Промптов и шаблонов', value: stats.prompts },
            { label: 'Картинок в БД', value: stats.assets },
          ].map((metric) => (
            <div key={metric.label} className="border border-white/40 rounded-none p-3 text-center">
              <p className="font-display text-[22px] font-bold text-gold-gradient tabular-nums">
                {metric.value}
              </p>
              <p className="text-[14px] text-white">{metric.label}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {error && (
        <GlassCard variant="gold" className="p-3.5 text-[14px] text-white">
          {error}
        </GlassCard>
      )}

      <div className="hidden md:flex flex-wrap gap-3">
        {TAB_OPTIONS.map((tab) => (
          <GoldButton
            key={tab.value}
            variant={activeTab === tab.value ? 'solid' : 'white-outline'}
            onClick={() => setActiveTab(tab.value)}
          >
            <span>{tab.label}</span>
          </GoldButton>
        ))}
      </div>

      <div className="md:hidden">
        <GlassDropdown
          label="Раздел админки"
          value={activeTab}
          options={TAB_OPTIONS}
          onChange={(val) => setActiveTab(val as AdminTab)}
        />
      </div>

      {activeTab === 'db' && (
        <AdminDbTab onMutated={() => loadAllData()} />
      )}
      {activeTab === 'logs' && (
        <AdminLogsTab logs={logs} summary={logSummary} onReload={loadLogs} />
      )}
      {activeTab === 'users' && (
        <AdminUsersTab users={users} onReload={() => loadAllData()} />
      )}
      {activeTab === 'prompts' && (
        <AdminPromptsTab prompts={prompts} onReload={() => loadAllData()} />
      )}
      {activeTab === 'assets' && (
        <AdminAssetsTab
          assets={assets}
          storageConfigured={Boolean(integrations?.fileStorageConfigured)}
          onReload={() => loadAllData()}
        />
      )}
    </section>
  );
}
