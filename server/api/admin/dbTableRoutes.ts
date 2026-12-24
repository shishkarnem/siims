import { Router } from 'express';
import { isDatabasePersistent } from '../../db/postgresClient.ts';
import { runProTalkQuery } from '../../db/protalkProxy.ts';
import { previewStore } from '../../db/previewStore.ts';
import { sanitizeText } from '../../utils/validators.ts';

export const dbTableRouter = Router();

export interface DbColumnMeta {
  name: string;
  dataType: string;
  udtName: string;
  isNullable: boolean;
  isPrimaryKey: boolean;
  isGenerated: boolean;
  isEditable: boolean;
}

export interface DbTableSummary {
  name: string;
  rowCount: number;
}

const IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const SENSITIVE_COLUMNS = new Set(['password_hash', 'token_hash']);

function quoteIdent(name: string): string {
  if (!IDENT_RE.test(name)) {
    throw new Error(`Недопустимый SQL-идентификатор: ${name}`);
  }
  return `"${name}"`;
}

async function listPublicTableNames(): Promise<string[]> {
  const { rows } = await runProTalkQuery<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name ASC`,
    [],
    true
  );
  return rows
    .map((r) => String(r.table_name || ''))
    .filter((name) => IDENT_RE.test(name));
}

async function loadTableColumns(tableName: string): Promise<{ columns: DbColumnMeta[]; primaryKey: string }> {
  const [colsRes, pkRes] = await Promise.all([
    runProTalkQuery<{
      column_name: string;
      data_type: string;
      udt_name: string;
      is_nullable: string;
      is_identity: string;
      column_default: string | null;
    }>(
      `SELECT column_name, data_type, udt_name, is_nullable, is_identity, column_default
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1
       ORDER BY ordinal_position ASC`,
      [tableName],
      true
    ),
    runProTalkQuery<{ column_name: string }>(
      `SELECT kcu.column_name
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
       WHERE tc.table_schema = 'public'
         AND tc.table_name = $1
         AND tc.constraint_type = 'PRIMARY KEY'
       ORDER BY kcu.ordinal_position ASC`,
      [tableName],
      true
    ),
  ]);

  const pkSet = new Set(pkRes.rows.map((r) => String(r.column_name || '')));
  const columns: DbColumnMeta[] = colsRes.rows
    .map((r) => {
      const name = String(r.column_name || '');
      const dataType = String(r.data_type || 'text');
      const udtName = String(r.udt_name || '');
      const isNullable = String(r.is_nullable).toUpperCase() === 'YES';
      const isIdentity = String(r.is_identity).toUpperCase() === 'YES';
      const isGenerated = isIdentity || (r.column_default !== null && String(r.column_default).includes('nextval('));
      const isPrimaryKey = pkSet.has(name);
      const isEditable = !isPrimaryKey && !isGenerated && !SENSITIVE_COLUMNS.has(name);
      return { name, dataType, udtName, isNullable, isPrimaryKey, isGenerated, isEditable };
    })
    .filter((c) => IDENT_RE.test(c.name));

  let primaryKey = pkRes.rows[0]?.column_name ? String(pkRes.rows[0].column_name) : '';
  if (!primaryKey) {
    const fallback = ['id', 'key', 'asset_key', 'slug'].find((k) => columns.some((c) => c.name === k));
    primaryKey = fallback || columns[0]?.name || 'id';
  }

  return { columns, primaryKey };
}

function sanitizeRowForOutput(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (SENSITIVE_COLUMNS.has(k)) {
      out[k] = v ? '•••••••• (скрыто)' : '';
    } else if (v !== null && typeof v === 'object') {
      out[k] = v;
    } else {
      out[k] = v;
    }
  }
  return out;
}

function coerceColumnValue(col: DbColumnMeta, raw: unknown): { value: unknown; cast: string } {
  const lowerType = col.dataType.toLowerCase();
  const lowerUdt = col.udtName.toLowerCase();

  if (raw === null || raw === undefined) {
    return { value: null, cast: '' };
  }

  if (lowerType === 'boolean' || lowerUdt === 'bool') {
    if (typeof raw === 'boolean') return { value: raw, cast: '::bool' };
    const s = String(raw).trim().toLowerCase();
    return { value: s === 'true' || s === '1' || s === 'yes' || s === 'да', cast: '::bool' };
  }

  if (
    lowerType.includes('integer') ||
    lowerType === 'bigint' ||
    lowerType === 'smallint' ||
    lowerUdt === 'int2' ||
    lowerUdt === 'int4' ||
    lowerUdt === 'int8'
  ) {
    const s = String(raw).trim();
    if (!s && col.isNullable) return { value: null, cast: '' };
    const n = Number(s);
    if (!Number.isFinite(n)) throw new Error(`Поле «${col.name}» должно быть целым числом.`);
    return { value: Math.trunc(n), cast: '' };
  }

  if (
    lowerType === 'numeric' ||
    lowerType === 'decimal' ||
    lowerType.includes('double') ||
    lowerType === 'real' ||
    lowerUdt === 'numeric' ||
    lowerUdt === 'float4' ||
    lowerUdt === 'float8'
  ) {
    const s = String(raw).trim();
    if (!s && col.isNullable) return { value: null, cast: '' };
    const n = Number(s);
    if (!Number.isFinite(n)) throw new Error(`Поле «${col.name}» должно быть числом.`);
    return { value: n, cast: '' };
  }

  if (lowerType === 'json' || lowerType === 'jsonb' || lowerUdt === 'json' || lowerUdt === 'jsonb') {
    const cast = lowerType === 'json' || lowerUdt === 'json' ? '::json' : '::jsonb';
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed && col.isNullable) return { value: null, cast };
      try {
        const parsed = JSON.parse(trimmed);
        return { value: JSON.stringify(parsed), cast };
      } catch {
        throw new Error(`Поле «${col.name}» должно содержать корректный JSON.`);
      }
    }
    return { value: JSON.stringify(raw), cast };
  }

  if (lowerType.includes('timestamp') || lowerType === 'date') {
    const s = String(raw).trim();
    if (!s && col.isNullable) return { value: null, cast: '' };
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error(`Поле «${col.name}» должно быть корректной датой.`);
    return { value: d.toISOString(), cast: lowerType === 'date' ? '::date' : '::timestamptz' };
  }

  return { value: String(raw), cast: '' };
}

function getPreviewTables(): DbTableSummary[] {
  return [
    { name: 'siims_assets', rowCount: previewStore.assets.size },
    { name: 'siims_prompts', rowCount: previewStore.prompts.size },
    { name: 'siims_users', rowCount: previewStore.users.size },
    { name: 'siims_wardrobe_items', rowCount: previewStore.items.size },
    { name: 'siims_looks', rowCount: previewStore.looks.size },
    { name: 'logs', rowCount: previewStore.logs.length },
  ];
}

dbTableRouter.get('/tables', async (_req, res) => {
  try {
    if (!isDatabasePersistent()) {
      res.json({ tables: getPreviewTables(), mode: 'preview' });
      return;
    }

    const tableNames = await listPublicTableNames();
    const summaries = await Promise.all(
      tableNames.map(async (name): Promise<DbTableSummary> => {
        try {
          const cntRes = await runProTalkQuery<{ cnt: string }>(
            `SELECT COUNT(*)::text AS cnt FROM ${quoteIdent(name)}`,
            [],
            true
          );
          return { name, rowCount: Number(cntRes.rows[0]?.cnt || 0) };
        } catch {
          return { name, rowCount: 0 };
        }
      })
    );

    res.json({ tables: summaries, mode: 'protalk-proxy' });
  } catch (err) {
    console.error('Ошибка получения списка таблиц БД:', err);
    res.status(500).json({ error: 'Не удалось получить список таблиц базы данных.' });
  }
});

dbTableRouter.get('/tables/:table', async (req, res) => {
  try {
    const tableName = sanitizeText(req.params.table, 64);
    if (!IDENT_RE.test(tableName)) {
      res.status(400).json({ error: 'Некорректное имя таблицы.' });
      return;
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const search = sanitizeText(req.query.search, 120);

    if (!isDatabasePersistent()) {
      const map: Record<string, Array<Record<string, unknown>>> = {
        siims_assets: Array.from(previewStore.assets.values()).map((a) => ({ ...a })),
        siims_prompts: Array.from(previewStore.prompts.values()).map((p) => ({ ...p })),
        siims_users: Array.from(previewStore.users.values()).map((u) => sanitizeRowForOutput({ ...u })),
        siims_wardrobe_items: Array.from(previewStore.items.values()).map((i) => ({ ...i })),
        siims_looks: Array.from(previewStore.looks.values()).map((l) => ({ ...l })),
        logs: previewStore.logs.map((l) => ({ ...l })),
      };
      const allRows = map[tableName];
      if (!allRows) {
        res.status(404).json({ error: 'Таблица не найдена.' });
        return;
      }
      const q = search.toLowerCase();
      const filtered = q
        ? allRows.filter((r) => JSON.stringify(r).toLowerCase().includes(q))
        : allRows;
      const sample = filtered[0] || allRows[0] || {};
      const primaryKey = tableName === 'siims_assets' ? 'assetKey' : tableName === 'siims_prompts' ? 'slug' : 'id';
      const columns: DbColumnMeta[] = Object.keys(sample).map((name) => ({
        name,
        dataType: typeof sample[name] === 'boolean' ? 'boolean' : typeof sample[name] === 'number' ? 'numeric' : 'text',
        udtName: typeof sample[name],
        isNullable: true,
        isPrimaryKey: name === primaryKey,
        isGenerated: false,
        isEditable: name !== primaryKey && !SENSITIVE_COLUMNS.has(name) && name !== 'passwordHash',
      }));
      res.json({
        table: tableName,
        primaryKey,
        columns,
        rows: filtered.slice(offset, offset + limit),
        total: filtered.length,
        limit,
        offset,
      });
      return;
    }

    const allowed = await listPublicTableNames();
    if (!allowed.includes(tableName)) {
      res.status(404).json({ error: 'Таблица не найдена в схеме public.' });
      return;
    }

    const { columns, primaryKey } = await loadTableColumns(tableName);
    const qTable = quoteIdent(tableName);
    const qPk = quoteIdent(primaryKey);

    let whereSql = '';
    const params: unknown[] = [];
    if (search) {
      const searchableCols = columns.filter((c) => !SENSITIVE_COLUMNS.has(c.name)).slice(0, 12);
      if (searchableCols.length > 0) {
        params.push(`%${search}%`);
        const clauses = searchableCols.map((c) => `COALESCE(${quoteIdent(c.name)}::text, '') ILIKE $1`);
        whereSql = `WHERE ${clauses.join(' OR ')}`;
      }
    }

    const countQuery = `SELECT COUNT(*)::text AS cnt FROM ${qTable} ${whereSql}`;
    const orderByCol = columns.some((c) => c.name === 'created_at')
      ? quoteIdent('created_at')
      : columns.some((c) => c.name === 'updated_at')
        ? quoteIdent('updated_at')
        : qPk;
    const dataQuery = `SELECT * FROM ${qTable} ${whereSql} ORDER BY ${orderByCol} DESC NULLS LAST LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;

    const [countRes, dataRes] = await Promise.all([
      runProTalkQuery<{ cnt: string }>(countQuery, params, true),
      runProTalkQuery<Record<string, unknown>>(dataQuery, [...params, limit, offset], true),
    ]);

    res.json({
      table: tableName,
      primaryKey,
      columns,
      rows: dataRes.rows.map(sanitizeRowForOutput),
      total: Number(countRes.rows[0]?.cnt || 0),
      limit,
      offset,
    });
  } catch (err) {
    console.error('Ошибка чтения таблицы БД:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Не удалось загрузить данные таблицы.' });
  }
});

dbTableRouter.patch('/tables/:table/:pkValue', async (req, res) => {
  try {
    const tableName = sanitizeText(req.params.table, 64);
    const pkValue = String(req.params.pkValue || '').trim();
    const updates = req.body?.values;

    if (!IDENT_RE.test(tableName) || !pkValue) {
      res.status(400).json({ error: 'Некорректное имя таблицы или идентификатор строки.' });
      return;
    }
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      res.status(400).json({ error: 'Передайте объект values с обновляемыми полями.' });
      return;
    }

    if (!isDatabasePersistent()) {
      res.status(400).json({ error: 'Прямое редактирование строк доступно только в постоянной базе PostgreSQL.' });
      return;
    }

    const allowed = await listPublicTableNames();
    if (!allowed.includes(tableName)) {
      res.status(404).json({ error: 'Таблица не найдена.' });
      return;
    }

    const { columns, primaryKey } = await loadTableColumns(tableName);
    const colMap = new Map(columns.map((c) => [c.name, c]));
    const pkCol = colMap.get(primaryKey);
    if (!pkCol) {
      res.status(400).json({ error: 'Не найден первичный ключ таблицы.' });
      return;
    }

    const setClauses: string[] = [];
    const params: unknown[] = [];

    for (const [colName, rawVal] of Object.entries(updates as Record<string, unknown>)) {
      const col = colMap.get(colName);
      if (!col || !col.isEditable) continue;
      const coerced = coerceColumnValue(col, rawVal);
      params.push(coerced.value);
      setClauses.push(`${quoteIdent(col.name)} = $${params.length}${coerced.cast}`);
    }

    if (colMap.has('updated_at') && !('updated_at' in (updates as Record<string, unknown>))) {
      setClauses.push(`${quoteIdent('updated_at')} = NOW()`);
    }

    if (setClauses.length === 0) {
      res.status(400).json({ error: 'Нет изменяемых полей для сохранения.' });
      return;
    }

    const pkCoerced = coerceColumnValue(pkCol, pkValue);
    params.push(pkCoerced.value);
    const sql = `UPDATE ${quoteIdent(tableName)}
                 SET ${setClauses.join(', ')}
                 WHERE ${quoteIdent(primaryKey)} = $${params.length}${pkCoerced.cast}
                 RETURNING *`;

    const result = await runProTalkQuery<Record<string, unknown>>(sql, params, true);
    if (!result.rows[0]) {
      res.status(404).json({ error: 'Строка не найдена в базе данных.' });
      return;
    }

    res.json({ ok: true, row: sanitizeRowForOutput(result.rows[0]) });
  } catch (err) {
    console.error('Ошибка редактирования строки БД:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Не удалось обновить строку.' });
  }
});

dbTableRouter.delete('/tables/:table/:pkValue', async (req, res) => {
  try {
    const tableName = sanitizeText(req.params.table, 64);
    const pkValue = String(req.params.pkValue || '').trim();

    if (!IDENT_RE.test(tableName) || !pkValue) {
      res.status(400).json({ error: 'Некорректное имя таблицы или идентификатор строки.' });
      return;
    }

    if (!isDatabasePersistent()) {
      res.status(400).json({ error: 'Прямое удаление строк доступно только в постоянной базе PostgreSQL.' });
      return;
    }

    const allowed = await listPublicTableNames();
    if (!allowed.includes(tableName)) {
      res.status(404).json({ error: 'Таблица не найдена.' });
      return;
    }

    const { columns, primaryKey } = await loadTableColumns(tableName);
    const pkCol = columns.find((c) => c.name === primaryKey);
    if (!pkCol) {
      res.status(400).json({ error: 'Не найден первичный ключ таблицы.' });
      return;
    }

    const pkCoerced = coerceColumnValue(pkCol, pkValue);
    const sql = `DELETE FROM ${quoteIdent(tableName)}
                 WHERE ${quoteIdent(primaryKey)} = $1${pkCoerced.cast}
                 RETURNING *`;
    const result = await runProTalkQuery<Record<string, unknown>>(sql, [pkCoerced.value], true);

    if (result.rowCount === 0 || !result.rows[0]) {
      res.status(404).json({ error: 'Строка не найдена или уже удалена.' });
      return;
    }

    res.json({ ok: true, deleted: sanitizeRowForOutput(result.rows[0]) });
  } catch (err) {
    console.error('Ошибка удаления строки БД:', err);
    res.status(400).json({ error: err instanceof Error ? err.message : 'Не удалось удалить строку.' });
  }
});
