import { useState } from 'react';
import { RefreshCw, Search, Sparkles } from 'lucide-react';
import {
  adminApi,
  type AdminLogRow,
  type LogCostSummary,
  type LogFilterQuery,
} from '../../services/adminApi';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

interface AdminLogsTabProps {
  logs: AdminLogRow[];
  summary: LogCostSummary;
  onReload: (query: LogFilterQuery) => Promise<void>;
}

const CHANNEL_OPTIONS = [
  { value: 'all', label: 'Все каналы / модели' },
  { value: 'nano_banana_3_829', label: 'Nano Banana 3 (🍌🍌🍌)' },
  { value: 'virtual_try_on', label: 'Классическая примерка' },
  { value: 'collage_selector', label: 'Подбор коллажа (Шаг 1)' },
  { value: 'wardrobe_recognize', label: 'Распознавание вещей' },
  { value: 'assistant_user', label: 'ИИ-стилист (пользователи)' },
  { value: 'assistant_guest', label: 'ИИ-стилист (гости)' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'Все статусы' },
  { value: 'success', label: 'Только успешные' },
  { value: 'error', label: 'Только ошибки' },
];

const SORT_OPTIONS = [
  { value: 'created_at:desc', label: 'Сначала новые' },
  { value: 'created_at:asc', label: 'Сначала старые' },
  { value: 'rub:desc', label: 'Дороже (₽)' },
  { value: 'rub:asc', label: 'Дешевле (₽)' },
  { value: 'tokens_total:desc', label: 'Больше токенов' },
  { value: 'tokens_total:asc', label: 'Меньше токенов' },
];

function formatRub(val: number): string {
  return `${Number(val || 0).toFixed(2)} ₽`;
}

export function AdminLogsTab({ logs, summary, onReload }: AdminLogsTabProps) {
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('all');
  const [uid, setUid] = useState('');
  const [status, setStatus] = useState<'all' | 'success' | 'error'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState('created_at:desc');
  const [busy, setBusy] = useState(false);
  const [pingResult, setPingResult] = useState('');

  const buildQuery = (): LogFilterQuery => {
    const [sortBy, sortDir] = sortKey.split(':') as [
      NonNullable<LogFilterQuery['sortBy']>,
      NonNullable<LogFilterQuery['sortDir']>,
    ];
    return {
      limit: 150,
      search: search.trim(),
      channel,
      uid: uid.trim(),
      status,
      dateFrom,
      dateTo,
      sortBy,
      sortDir,
    };
  };

  const handleRefresh = async () => {
    setBusy(true);
    try {
      await onReload(buildQuery());
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setSearch('');
    setChannel('all');
    setUid('');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
    setSortKey('created_at:desc');
    setBusy(true);
    try {
      await onReload({ limit: 150, sortBy: 'created_at', sortDir: 'desc' });
    } finally {
      setBusy(false);
    }
  };

  const handlePingBot = async () => {
    setBusy(true);
    setPingResult('');
    try {
      const res = await adminApi.testBot('Тестовый пинг из панели /system-admin Siims');
      setPingResult(`Ответ (${res.source}, чат ${res.chatId}): ${res.reply}`);
      await onReload(buildQuery());
    } catch (err) {
      setPingResult(err instanceof Error ? err.message : 'Ошибка тестового запроса.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Всего вызовов', value: String(summary.count) },
          { label: 'Токены', value: summary.totalTokens.toLocaleString('ru-RU') },
          { label: 'Себестоимость', value: formatRub(summary.totalRub) },
          { label: 'Средняя цена', value: formatRub(summary.avgRub) },
          { label: 'Ошибки', value: String(summary.errorCount) },
        ].map((card) => (
          <GlassCard key={card.label} variant="gold" className="p-3 text-center">
            <p className="font-display text-[20px] font-bold text-gold-gradient tabular-nums">
              {card.value}
            </p>
            <p className="text-[14px] text-white">{card.label}</p>
          </GlassCard>
        ))}
      </div>

      <GlassCard variant="gold" className="flat-on-mobile flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-amber-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по запросу, ответу, ошибке, каналу..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-none input-glass text-[14px]"
            />
          </div>
          <input
            type="text"
            value={uid}
            onChange={(e) => setUid(e.target.value)}
            placeholder="Фильтр по UID / chat_id"
            className="w-full min-h-[46px] px-4 rounded-none input-glass text-[14px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <GlassDropdown
            label="Канал / модель"
            value={channel}
            options={CHANNEL_OPTIONS}
            onChange={setChannel}
          />
          <GlassDropdown
            label="Статус"
            value={status}
            options={STATUS_OPTIONS}
            onChange={(val) => setStatus(val as 'all' | 'success' | 'error')}
          />
          <GlassDropdown
            label="Сортировка"
            value={sortKey}
            options={SORT_OPTIONS}
            onChange={setSortKey}
          />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Дата от"
            className="w-full min-h-[46px] px-3 rounded-none input-glass text-[14px]"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Дата до"
            className="w-full min-h-[46px] px-3 rounded-none input-glass text-[14px]"
          />
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
          <GoldButton variant="solid" onClick={() => void handleRefresh()} disabled={busy}>
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Применить фильтры</span>
          </GoldButton>
          <GoldButton variant="white-outline" onClick={() => void handleReset()} disabled={busy}>
            <span>Сбросить</span>
          </GoldButton>
          <GoldButton variant="gold-outline" onClick={() => void handlePingBot()} disabled={busy}>
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Тест бота</span>
          </GoldButton>
        </div>

        {pingResult && (
          <div className="border border-white/50 rounded-none p-3 text-[14px] text-white break-words">
            {pingResult}
          </div>
        )}
      </GlassCard>

      {logs.length === 0 ? (
        <GlassCard variant="white" className="py-10 text-center">
          <p className="text-[15px] text-white">
            По выбранным фильтрам записей в таблице logs не найдено.
          </p>
        </GlassCard>
      ) : (
        <div className="flex flex-col gap-4">
          {logs.map((row, idx) => (
            <GlassCard
              key={row.id || `${row.channelId}-${idx}`}
              variant={row.functionError ? 'gold' : 'white'}
              className="flex flex-col gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <span className="font-display font-semibold text-gold-gradient break-all">
                  {row.channelName || 'chat'} · chat_id: {row.channelId || '—'}
                </span>
                <div className="flex items-center gap-3">
                  <span className="border border-amber-200/80 px-2.5 py-0.5 text-amber-200 font-semibold tabular-nums">
                    {formatRub(row.rub)}
                  </span>
                  <span className="text-white tabular-nums">
                    {row.createdAt ? formatRussianDate(row.createdAt) : ''}
                  </span>
                </div>
              </div>

              <div className="text-[14px] text-amber-200 flex flex-wrap gap-x-4 gap-y-1">
                <span>UID: {row.userSocialId || '—'}</span>
                <span>bot_id: {row.botId || '—'}</span>
                <span>llm: {row.llm || '—'}</span>
                <span>key: {row.apiKey || '[db]'}</span>
                <span className="tabular-nums">tokens: {row.tokensTotal}</span>
              </div>

              <div className="border-t border-white/30 pt-2.5 flex flex-col gap-2 text-[14px] text-white">
                <p className="break-words whitespace-pre-line">
                  <strong className="text-amber-200">Запрос: </strong>
                  {row.userMessage || '—'}
                </p>
                {row.botReply && (
                  <p className="break-words whitespace-pre-line">
                    <strong className="text-amber-200">Ответ: </strong>
                    {row.botReply}
                  </p>
                )}
                {row.functionError && (
                  <p className="break-words">
                    <strong className="text-amber-200">Ошибка: </strong>
                    {row.functionError}
                  </p>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
