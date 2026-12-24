import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  adminApi,
  type DbTableDataResponse,
  type DbTableSummary,
} from '../../../services/adminApi';
import { GlassCard } from '../../ui/GlassCard';
import { GlassDropdown } from '../../ui/GlassDropdown';
import { GlassModal } from '../../ui/GlassModal';
import { GoldButton } from '../../ui/GoldButton';
import { DbConfirmModal } from './DbConfirmModal';
import { DbRowEditModal } from './DbRowEditModal';

const PAGE_SIZE = 30;

function isImageUrlCell(colName: string, value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  if (/(image|avatar|url|selfie|poster)/i.test(colName)) return true;
  return /\.(png|jpe?g|webp|gif)(\?|$)/i.test(trimmed);
}

function formatCellPreview(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') {
    const json = JSON.stringify(value);
    return json.length > 90 ? `${json.slice(0, 90)}…` : json;
  }
  const str = String(value);
  return str.length > 90 ? `${str.slice(0, 90)}…` : str;
}

interface AdminDbTabProps {
  onMutated?: () => Promise<void> | void;
}

export function AdminDbTab({ onMutated }: AdminDbTabProps) {
  const [tables, setTables] = useState<DbTableSummary[]>([]);
  const [dbMode, setDbMode] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [tableData, setTableData] = useState<DbTableDataResponse | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchApplied, setSearchApplied] = useState('');
  const [offset, setOffset] = useState(0);
  const [loadingTables, setLoadingTables] = useState(false);
  const [loadingRows, setLoadingRows] = useState(false);
  const [busyMutation, setBusyMutation] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(null);
  const [editError, setEditError] = useState('');
  const [deletingRow, setDeletingRow] = useState<Record<string, unknown> | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [previewImage, setPreviewImage] = useState<{ url: string; label: string } | null>(null);

  const loadTables = useCallback(async (keepSelection = true) => {
    setLoadingTables(true);
    try {
      const res = await adminApi.listDbTables();
      setTables(res.tables);
      setDbMode(res.mode);
      setSelectedTable((prev) => {
        if (keepSelection && prev && res.tables.some((t) => t.name === prev)) return prev;
        return res.tables[0]?.name || '';
      });
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить список таблиц.');
    } finally {
      setLoadingTables(false);
    }
  }, []);

  const loadRows = useCallback(
    async (tableName: string, nextOffset: number, nextSearch: string) => {
      if (!tableName) return;
      setLoadingRows(true);
      try {
        const res = await adminApi.getDbTableRows(tableName, {
          limit: PAGE_SIZE,
          offset: nextOffset,
          search: nextSearch,
        });
        setTableData(res);
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Не удалось загрузить данные таблицы.');
      } finally {
        setLoadingRows(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadTables(false);
  }, [loadTables]);

  useEffect(() => {
    if (selectedTable) {
      void loadRows(selectedTable, offset, searchApplied);
    }
  }, [selectedTable, offset, searchApplied, loadRows]);

  const handleSelectTable = (name: string) => {
    if (name === selectedTable) return;
    setSelectedTable(name);
    setOffset(0);
    setSearchInput('');
    setSearchApplied('');
    setNotice('');
    setError('');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setSearchApplied(searchInput.trim());
  };

  const handleSaveEdit = async (pkValue: string, changedValues: Record<string, unknown>) => {
    if (!selectedTable) return;
    setBusyMutation(true);
    setEditError('');
    setNotice('');
    try {
      await adminApi.updateDbRow(selectedTable, pkValue, changedValues);
      setEditingRow(null);
      setNotice(`Строка (${pkValue}) в таблице «${selectedTable}» успешно обновлена.`);
      await Promise.all([
        loadRows(selectedTable, offset, searchApplied),
        loadTables(true),
        onMutated ? onMutated() : Promise.resolve(),
      ]);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Ошибка обновления строки.');
    } finally {
      setBusyMutation(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRow || !tableData || !selectedTable) return;
    const pkValue = String(deletingRow[tableData.primaryKey] ?? '');
    setBusyMutation(true);
    setDeleteError('');
    setNotice('');
    try {
      await adminApi.deleteDbRow(selectedTable, pkValue);
      setDeletingRow(null);
      setNotice(`Строка (${pkValue}) удалена из таблицы «${selectedTable}».`);
      await Promise.all([
        loadRows(selectedTable, offset, searchApplied),
        loadTables(true),
        onMutated ? onMutated() : Promise.resolve(),
      ]);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Ошибка удаления строки.');
    } finally {
      setBusyMutation(false);
    }
  };

  const tableOptions = useMemo(
    () =>
      tables.map((t) => ({
        value: t.name,
        label: `${t.name} (${t.rowCount})`,
      })),
    [tables]
  );

  const totalRows = tableData?.total || 0;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));

  return (
    <div className="w-full flex flex-col lg:flex-row gap-4 lg:gap-5 items-start">
      {/* Left sidebar: tables list (desktop) */}
      <aside className="hidden lg:block w-64 xl:w-72 shrink-0 sticky top-4">
        <GlassCard variant="gold" ornamentSize="sm" className="p-4 flex flex-col gap-3">
          <div className="relative z-10 flex items-center justify-between gap-2 pb-2 border-b border-amber-200/35">
            <div className="flex items-center gap-2 min-w-0">
              <Database className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-[16px] font-bold text-gold-gradient truncate">
                Таблицы БД
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadTables(true)}
              aria-label="Обновить список таблиц"
              className="min-h-[36px] min-w-[36px] rounded-none border border-white/40 hover:border-amber-200 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-white ${loadingTables ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 flex flex-col gap-2 max-h-[70vh] overflow-y-auto pr-1">
            {tables.length === 0 && (
              <p className="text-[14px] text-white/80 py-2">
                {loadingTables ? 'Загрузка таблиц...' : 'Таблицы не найдены'}
              </p>
            )}
            {tables.map((t) => {
              const active = t.name === selectedTable;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => handleSelectTable(t.name)}
                  className={`w-full text-left px-3 py-2.5 rounded-none border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    active
                      ? 'border-amber-200 backdrop-blur-md text-gold-gradient font-semibold'
                      : 'border-white/30 hover:border-amber-200/70 text-white'
                  }`}
                >
                  <span className="text-[14px] break-all leading-snug">{t.name}</span>
                  <span className="text-[14px] tabular-nums shrink-0 text-white">
                    {t.rowCount}
                  </span>
                </button>
              );
            })}
          </div>
          {dbMode && (
            <p className="relative z-10 pt-2 border-t border-white/20 text-[14px] text-white/85 break-words">
              Режим: {dbMode === 'protalk-proxy' ? 'PostgreSQL' : 'предпросмотр'}
            </p>
          )}
        </GlassCard>
      </aside>

      {/* Mobile table switcher */}
      <div className="lg:hidden w-full">
        <GlassDropdown
          label="Таблица базы данных"
          value={selectedTable}
          options={tableOptions}
          onChange={handleSelectTable}
        />
      </div>

      {/* Right pane: full-width table viewer */}
      <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
        <GlassCard variant="gold" ornamentSize="sm" className="p-4 sm:p-5">
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-gold-gradient break-all">
                  {selectedTable || 'Выберите таблицу'}
                </h2>
                <p className="text-[14px] text-white mt-0.5">
                  Записей: {totalRows} · ключ: {tableData?.primaryKey || '—'} · стр. {currentPage} из {totalPages}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <GoldButton
                  variant="gold-outline"
                  onClick={() => void loadRows(selectedTable, offset, searchApplied)}
                  disabled={loadingRows || !selectedTable}
                >
                  <RefreshCw className={`w-4 h-4 shrink-0 ${loadingRows ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Обновить</span>
                </GoldButton>
              </div>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-amber-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Поиск по значениям таблицы..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 rounded-none input-glass text-[14px] text-white"
                />
              </div>
              <GoldButton variant="solid" type="submit" disabled={!selectedTable}>
                <span>Найти</span>
              </GoldButton>
              {searchApplied && (
                <GoldButton
                  variant="white-outline"
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearchApplied('');
                    setOffset(0);
                  }}
                >
                  <span>Сбросить</span>
                </GoldButton>
              )}
            </form>

            {error && (
              <div className="border border-amber-200/80 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
                <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">{error}</span>
              </div>
            )}

            {notice && (
              <div className="border border-white/60 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
                <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">{notice}</span>
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard variant="white" ornamentSize="sm" className="p-0 sm:p-0 overflow-hidden">
          <div className="relative z-10 w-full overflow-x-auto">
            {loadingRows && !tableData ? (
              <p className="p-6 text-center text-[15px] text-white">Загружаем строки таблицы...</p>
            ) : !tableData || tableData.rows.length === 0 ? (
              <p className="p-6 text-center text-[15px] text-white">
                {loadingRows ? 'Обновление данных...' : 'В этой таблице пока нет подходящих записей.'}
              </p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="border-b border-amber-200/60">
                    <th className="px-3.5 py-3 text-[14px] font-semibold text-gold-gradient whitespace-nowrap sticky left-0 backdrop-blur-md border-r border-white/25 z-10">
                      Действия
                    </th>
                    {tableData.columns.map((col) => (
                      <th
                        key={col.name}
                        className="px-3.5 py-3 text-[14px] font-semibold text-gold-gradient whitespace-nowrap border-r border-white/15"
                      >
                        {col.name}
                        {col.isPrimaryKey ? ' ★' : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableData.rows.map((row, idx) => {
                    const pkVal = String(row[tableData.primaryKey] ?? idx);
                    return (
                      <tr
                        key={pkVal}
                        className="border-b border-white/20 align-top"
                      >
                        <td className="px-3 py-2.5 whitespace-nowrap sticky left-0 backdrop-blur-md border-r border-white/25">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditError('');
                                setEditingRow(row);
                              }}
                              title="Редактировать строку"
                              aria-label={`Редактировать строку ${pkVal}`}
                              className="min-h-[38px] min-w-[38px] rounded-none btn-glass-gold-outline flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-4 h-4 text-white" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeletingRow(row);
                              }}
                              title="Удалить строку"
                              aria-label={`Удалить строку ${pkVal}`}
                              className="min-h-[38px] min-w-[38px] rounded-none border border-white/60 hover:border-amber-200 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4 text-white" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                        {tableData.columns.map((col) => {
                          const cellVal = row[col.name];
                          const isImg = isImageUrlCell(col.name, cellVal);
                          return (
                            <td
                              key={col.name}
                              className="px-3.5 py-2.5 text-[14px] text-white border-r border-white/10 max-w-[260px]"
                            >
                              {isImg ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewImage({
                                      url: cellVal,
                                      label: `${selectedTable} · ${col.name} (#${pkVal})`,
                                    })
                                  }
                                  className="flex items-center gap-2.5 text-left group cursor-pointer"
                                >
                                  <img
                                    src={cellVal}
                                    alt={col.name}
                                    referrerPolicy="no-referrer"
                                    className="w-11 h-11 object-cover border border-amber-200/70 shrink-0"
                                  />
                                  <span className="text-[14px] text-white underline underline-offset-4 break-all">
                                    Открыть
                                  </span>
                                </button>
                              ) : (
                                <span className="break-words whitespace-pre-wrap">
                                  {formatCellPreview(cellVal)}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {tableData && totalPages > 1 && (
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/25">
              <p className="text-[14px] text-white">
                Показаны {offset + 1}–{Math.min(offset + tableData.rows.length, totalRows)} из {totalRows}
              </p>
              <div className="flex gap-2.5">
                <GoldButton
                  variant="white-outline"
                  disabled={offset <= 0 || loadingRows}
                  onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Назад</span>
                </GoldButton>
                <GoldButton
                  variant="gold-outline"
                  disabled={offset + PAGE_SIZE >= totalRows || loadingRows}
                  onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                >
                  <span>Вперёд</span>
                  <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </GoldButton>
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Edit Row Modal (+ confirmation step inside) */}
      <DbRowEditModal
        open={Boolean(editingRow)}
        table={selectedTable}
        primaryKey={tableData?.primaryKey || 'id'}
        columns={tableData?.columns || []}
        row={editingRow}
        busy={busyMutation}
        error={editError}
        onClose={() => setEditingRow(null)}
        onSave={handleSaveEdit}
      />

      {/* Delete Row Confirmation Modal */}
      <DbConfirmModal
        open={Boolean(deletingRow)}
        title="Подтвердите удаление строки"
        subtitle={
          tableData && deletingRow
            ? `Таблица «${selectedTable}» · ${tableData.primaryKey} = ${String(deletingRow[tableData.primaryKey] ?? '')}`
            : undefined
        }
        description="Строка будет безвозвратно удалена из базы данных PostgreSQL. Продолжить?"
        confirmLabel="Да, удалить"
        cancelLabel="Отмена"
        busy={busyMutation}
        error={deleteError}
        onConfirm={() => void handleConfirmDelete()}
        onClose={() => setDeletingRow(null)}
      />

      {/* Image Preview Lightbox */}
      <GlassModal
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.label || 'Просмотр изображения'}
        maxWidthClass="max-w-3xl"
      >
        {previewImage && (
          <div className="flex flex-col gap-4 items-center">
            <div className="w-full border border-amber-200/60 p-2 flex items-center justify-center">
              <img
                src={previewImage.url}
                alt={previewImage.label}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>
            <a
              href={previewImage.url}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] px-5 rounded-none btn-glass-gold-outline inline-flex items-center gap-2 text-[14px] text-white"
            >
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Открыть оригинал в новой вкладке</span>
            </a>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
