import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Save } from 'lucide-react';
import type { DbColumnMeta } from '../../../services/adminApi';
import { GlassModal } from '../../ui/GlassModal';
import { GoldButton } from '../../ui/GoldButton';
import { DbConfirmModal } from './DbConfirmModal';

interface DbRowEditModalProps {
  open: boolean;
  table: string;
  primaryKey: string;
  columns: DbColumnMeta[];
  row: Record<string, unknown> | null;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (pkValue: string, changedValues: Record<string, unknown>) => Promise<void>;
}

function serializeInitialValue(col: DbColumnMeta, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (col.dataType.toLowerCase().includes('json') || col.udtName.toLowerCase().includes('json')) {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
}

export function DbRowEditModal({
  open,
  table,
  primaryKey,
  columns,
  row,
  busy,
  error,
  onClose,
  onSave,
}: DbRowEditModalProps) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [nullFlags, setNullFlags] = useState<Record<string, boolean>>({});
  const [localError, setLocalError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const editableColumns = useMemo(
    () => columns.filter((col) => col.isEditable),
    [columns]
  );

  useEffect(() => {
    if (!open || !row) return;
    const nextDraft: Record<string, string> = {};
    const nextNulls: Record<string, boolean> = {};
    for (const col of columns) {
      const val = row[col.name];
      nextNulls[col.name] = val === null || val === undefined;
      nextDraft[col.name] = serializeInitialValue(col, val);
    }
    setDraft(nextDraft);
    setNullFlags(nextNulls);
    setLocalError('');
    setConfirmOpen(false);
  }, [open, row, columns]);

  const pkValue = row ? String(row[primaryKey] ?? '') : '';

  const computeChanges = (): Record<string, unknown> | null => {
    if (!row) return null;
    const changes: Record<string, unknown> = {};
    for (const col of editableColumns) {
      const isNullNow = Boolean(nullFlags[col.name]);
      const origVal = row[col.name];
      const wasNull = origVal === null || origVal === undefined;
      const origSerialized = serializeInitialValue(col, origVal);
      const nextRaw = draft[col.name] ?? '';

      if (isNullNow && wasNull) continue;
      if (isNullNow && !wasNull) {
        changes[col.name] = null;
        continue;
      }
      if (!isNullNow && nextRaw === origSerialized && !wasNull) continue;

      const lower = col.dataType.toLowerCase();
      if (lower.includes('json') || col.udtName.toLowerCase().includes('json')) {
        if (nextRaw.trim()) {
          try {
            JSON.parse(nextRaw);
          } catch {
            setLocalError(`Поле «${col.name}» содержит некорректный JSON.`);
            return null;
          }
        }
        changes[col.name] = nextRaw;
      } else if (lower === 'boolean' || col.udtName.toLowerCase() === 'bool') {
        changes[col.name] = nextRaw === 'true';
      } else {
        changes[col.name] = nextRaw;
      }
    }
    return changes;
  };

  const handleRequestSave = () => {
    setLocalError('');
    const changes = computeChanges();
    if (!changes) return;
    if (Object.keys(changes).length === 0) {
      setLocalError('Вы не изменили ни одного поля.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    const changes = computeChanges();
    if (!changes || Object.keys(changes).length === 0) {
      setConfirmOpen(false);
      return;
    }
    await onSave(pkValue, changes);
    setConfirmOpen(false);
  };

  const pendingChangesCount = useMemo(() => {
    if (!row) return 0;
    let cnt = 0;
    for (const col of editableColumns) {
      const isNullNow = Boolean(nullFlags[col.name]);
      const origVal = row[col.name];
      const wasNull = origVal === null || origVal === undefined;
      if (isNullNow !== wasNull) {
        cnt += 1;
      } else if (!isNullNow && (draft[col.name] ?? '') !== serializeInitialValue(col, origVal)) {
        cnt += 1;
      }
    }
    return cnt;
  }, [row, editableColumns, nullFlags, draft]);

  return (
    <>
      <GlassModal
        open={open && !confirmOpen}
        onClose={busy ? () => {} : onClose}
        title={`Редактирование строки`}
        subtitle={`Таблица «${table}» · ${primaryKey} = ${pkValue}`}
        maxWidthClass="max-w-2xl"
      >
        <div className="flex flex-col gap-4">
          {(error || localError) && (
            <div className="border border-amber-200/80 rounded-none p-3 flex items-start gap-2.5 text-[14px] text-white">
              <AlertCircle className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">{error || localError}</span>
            </div>
          )}

          {editableColumns.length === 0 ? (
            <p className="text-[14px] text-white">В этой таблице нет редактируемых полей.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {editableColumns.map((col) => {
                const lowerType = col.dataType.toLowerCase();
                const isBool = lowerType === 'boolean' || col.udtName.toLowerCase() === 'bool';
                const isJson = lowerType.includes('json') || col.udtName.toLowerCase().includes('json');
                const valStr = draft[col.name] ?? '';
                const isMultiline = isJson || valStr.length > 90 || valStr.includes('\n') || col.name.includes('template') || col.name.includes('message') || col.name.includes('reply') || col.name.includes('description');
                const isNull = Boolean(nullFlags[col.name]);

                return (
                  <div key={col.name} className="flex flex-col gap-1.5 border-b border-white/15 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[14px] font-semibold text-gold-gradient break-all">
                        {col.name}
                        <span className="ml-2 font-normal text-white/80">({col.dataType})</span>
                      </label>
                      {col.isNullable && (
                        <button
                          type="button"
                          onClick={() =>
                            setNullFlags((prev) => ({ ...prev, [col.name]: !prev[col.name] }))
                          }
                          className="text-[14px] text-white underline underline-offset-4 cursor-pointer"
                        >
                          {isNull ? 'Указать значение' : 'Сделать NULL'}
                        </button>
                      )}
                    </div>

                    {isNull ? (
                      <div className="px-3.5 py-2.5 border border-white/30 rounded-none text-[14px] text-white/75">
                        NULL
                      </div>
                    ) : isBool ? (
                      <select
                        value={valStr === 'true' ? 'true' : 'false'}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, [col.name]: e.target.value }))
                        }
                        className="min-h-[44px] px-3.5 rounded-none input-glass text-[14px] text-white"
                      >
                        <option value="true" className="bg-[#03284b] text-white">true (Да)</option>
                        <option value="false" className="bg-[#03284b] text-white">false (Нет)</option>
                      </select>
                    ) : isMultiline ? (
                      <textarea
                        rows={isJson ? 5 : 3}
                        value={valStr}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, [col.name]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-none input-glass text-[14px] text-white leading-relaxed"
                      />
                    ) : (
                      <input
                        type="text"
                        value={valStr}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, [col.name]: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-none input-glass text-[14px] text-white"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
            <GoldButton variant="white-outline" onClick={onClose} disabled={busy}>
              <span>Отмена</span>
            </GoldButton>
            <GoldButton
              variant="solid"
              onClick={handleRequestSave}
              disabled={busy || editableColumns.length === 0}
            >
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Сохранить ({pendingChangesCount})</span>
            </GoldButton>
          </div>
        </div>
      </GlassModal>

      <DbConfirmModal
        open={open && confirmOpen}
        title="Подтвердите сохранение изменений"
        subtitle={`Таблица «${table}» · ${primaryKey} = ${pkValue}`}
        description={`Вы действительно хотите перезаписать ${pendingChangesCount} изменённых полей в базе данных? Действие выполняется синхронно.`}
        confirmLabel="Да, сохранить в БД"
        cancelLabel="Вернуться к правке"
        busy={busy}
        error={error}
        onConfirm={() => void handleConfirmSave()}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}
