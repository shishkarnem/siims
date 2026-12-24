import {
  IIRKI_FREE_GENERATIONS_PER_DAY,
  IIRKI_FREE_RECOGNITIONS_PER_DAY,
  IIRKI_GENERATION_COST,
  IIRKI_RECOGNITION_COST,
  IIRKI_REFERRAL_BONUS,
  computeCostRub,
  getMoscowDateKey,
  getNextMoscowResetIso,
} from '../config/constants.ts';
import {
  type DailyUsageSummary,
  type DbLogEntry,
  type DbTransaction,
  type DbUser,
  type LogCostSummary,
  type LogFilterOptions,
  type TransactionType,
} from './postgresSchema.ts';
import { runProTalkQuery } from './protalkProxy.ts';
import { isDatabasePersistent } from './postgresClient.ts';
import { previewStore } from './previewStore.ts';
import { generateId } from '../utils/crypto.ts';

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

function mapTxRow(r: Record<string, unknown>): DbTransaction {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    uid: String(r.uid || ''),
    amount: Number(r.amount || 0),
    balanceAfter: Number(r.balance_after || 0),
    txType: String(r.tx_type || 'admin_adjust') as TransactionType,
    description: String(r.description || ''),
    meta: parseJsonObject(r.meta),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

function mapLogRow(r: Record<string, unknown>): DbLogEntry {
  const tokensTotal = Number(r.tokens_total || 0);
  const rawRub = r.rub !== undefined && r.rub !== null ? Number(r.rub) : computeCostRub(tokensTotal);
  return {
    id: String(r.id),
    channelId: String(r.channel_id || ''),
    userSocialId: String(r.user_social_id || ''),
    userMessage: String(r.user_message || ''),
    botReply: String(r.bot_reply || ''),
    channelName: String(r.channel_name || ''),
    botId: String(r.bot_id || ''),
    llm: String(r.llm || ''),
    apiKey: String(r.api_key || ''),
    tokensTotal,
    tokensInSource: Number(r.tokens_in_source || 0),
    tokensOutSource: Number(r.tokens_out_source || 0),
    functionError: String(r.function_error || ''),
    functionCallParams: String(r.function_call_params || ''),
    serverName: String(r.server_name || ''),
    tokensUser: Number(r.tokens_user || 0),
    rub: Number.isFinite(rawRub) ? Number(rawRub.toFixed(4)) : computeCostRub(tokensTotal),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : undefined,
  };
}

export interface ReferralProfileSummary {
  uid: string;
  displayName: string;
  avatarUrl: string;
  createdAt: string;
}

export interface ReferralOverview {
  referrer: ReferralProfileSummary | null;
  invited: Array<ReferralProfileSummary & { bonusGranted: boolean }>;
  totalEarned: number;
}

export interface ChargeResult {
  ok: boolean;
  usedFree: boolean;
  chargedAmount: number;
  balanceAfter: number;
  error?: string;
}

const previewTransactions: DbTransaction[] = [];
const previewDailyUsage = new Map<string, { freeGen: number; freeRec: number }>();

export const economyRepo = {
  async recordTransaction(input: {
    userId: string;
    uid: string;
    amount: number;
    balanceAfter: number;
    txType: TransactionType;
    description: string;
    meta?: Record<string, unknown>;
  }): Promise<DbTransaction> {
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery(
        `INSERT INTO siims_transactions (user_id, uid, amount, balance_after, tx_type, description, meta)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         RETURNING id, user_id, uid, amount, balance_after, tx_type, description, meta, created_at`,
        [
          input.userId,
          input.uid,
          Math.trunc(input.amount),
          Math.trunc(input.balanceAfter),
          input.txType,
          input.description.slice(0, 300),
          JSON.stringify(input.meta || {}),
        ],
        true
      );
      return mapTxRow(rows[0]);
    }
    const tx: DbTransaction = {
      id: generateId(),
      userId: input.userId,
      uid: input.uid,
      amount: Math.trunc(input.amount),
      balanceAfter: Math.trunc(input.balanceAfter),
      txType: input.txType,
      description: input.description,
      meta: input.meta || {},
      createdAt: new Date().toISOString(),
    };
    previewTransactions.unshift(tx);
    return tx;
  },

  async adjustBalance(input: {
    userId: string;
    uid: string;
    amount: number;
    txType: TransactionType;
    description: string;
    meta?: Record<string, unknown>;
  }): Promise<{ ok: boolean; balanceAfter: number; transaction?: DbTransaction; error?: string }> {
    const delta = Math.trunc(input.amount);
    if (delta === 0) {
      return { ok: true, balanceAfter: await this.getBalance(input.userId) };
    }

    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery<{ balance_iirki: number }>(
        delta < 0
          ? `UPDATE siims_users
             SET balance_iirki = balance_iirki + $2
             WHERE id = $1 AND balance_iirki + $2 >= 0
             RETURNING balance_iirki`
          : `UPDATE siims_users
             SET balance_iirki = balance_iirki + $2
             WHERE id = $1
             RETURNING balance_iirki`,
        [input.userId, delta],
        true
      );
      if (!rows[0]) {
        const current = await this.getBalance(input.userId);
        return {
          ok: false,
          balanceAfter: current,
          error: `Недостаточно ИИрок. На счете ${current}, требуется ${Math.abs(delta)}.`,
        };
      }
      const balanceAfter = Number(rows[0].balance_iirki);
      const tx = await this.recordTransaction({
        ...input,
        amount: delta,
        balanceAfter,
      });
      return { ok: true, balanceAfter, transaction: tx };
    }

    const user = previewStore.users.get(input.userId);
    if (!user) return { ok: false, balanceAfter: 0, error: 'Пользователь не найден.' };
    const next = user.balanceIirki + delta;
    if (next < 0) {
      return {
        ok: false,
        balanceAfter: user.balanceIirki,
        error: `Недостаточно ИИрок. На счете ${user.balanceIirki}, требуется ${Math.abs(delta)}.`,
      };
    }
    user.balanceIirki = next;
    previewStore.users.set(user.id, user);
    const tx = await this.recordTransaction({ ...input, amount: delta, balanceAfter: next });
    return { ok: true, balanceAfter: next, transaction: tx };
  },

  async getBalance(userId: string): Promise<number> {
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery<{ balance_iirki: number }>(
        `SELECT balance_iirki FROM siims_users WHERE id = $1 LIMIT 1`,
        [userId],
        true
      );
      return Number(rows[0]?.balance_iirki ?? 0);
    }
    return previewStore.users.get(userId)?.balanceIirki ?? 0;
  },

  async getDailyUsage(userId: string): Promise<DailyUsageSummary> {
    const usageDate = getMoscowDateKey();
    const nextResetAt = getNextMoscowResetIso();
    let freeGen = 0;
    let freeRec = 0;

    if (isDatabasePersistent()) {
      // Remove expired daily balances so previous day's free quota never carries over
      await runProTalkQuery(
        `DELETE FROM siims_daily_usage WHERE user_id = $1 AND usage_date < $2`,
        [userId, usageDate],
        true
      ).catch(() => {});

      const { rows } = await runProTalkQuery<{
        free_generations_used: number;
        free_recognitions_used: number;
      }>(
        `SELECT free_generations_used, free_recognitions_used
         FROM siims_daily_usage
         WHERE user_id = $1 AND usage_date = $2
         LIMIT 1`,
        [userId, usageDate],
        true
      );
      if (rows[0]) {
        freeGen = Number(rows[0].free_generations_used || 0);
        freeRec = Number(rows[0].free_recognitions_used || 0);
      }
    } else {
      for (const k of Array.from(previewDailyUsage.keys())) {
        if (k.startsWith(`${userId}:`) && k !== `${userId}:${usageDate}`) {
          previewDailyUsage.delete(k);
        }
      }
      const entry = previewDailyUsage.get(`${userId}:${usageDate}`);
      if (entry) {
        freeGen = entry.freeGen;
        freeRec = entry.freeRec;
      }
    }

    return {
      usageDate,
      nextResetAt,
      freeGenerationsUsed: freeGen,
      freeGenerationsLimit: IIRKI_FREE_GENERATIONS_PER_DAY,
      freeGenerationsLeft: Math.max(0, IIRKI_FREE_GENERATIONS_PER_DAY - freeGen),
      freeRecognitionsUsed: freeRec,
      freeRecognitionsLimit: IIRKI_FREE_RECOGNITIONS_PER_DAY,
      freeRecognitionsLeft: Math.max(0, IIRKI_FREE_RECOGNITIONS_PER_DAY - freeRec),
    };
  },

  async consumeGeneration(userId: string, uid: string, description: string): Promise<ChargeResult> {
    const usageDate = getMoscowDateKey();
    const usage = await this.getDailyUsage(userId);
    if (usage.freeGenerationsLeft > 0) {
      if (isDatabasePersistent()) {
        await runProTalkQuery(
          `INSERT INTO siims_daily_usage (user_id, usage_date, free_generations_used, free_recognitions_used, updated_at)
           VALUES ($1, $2, 1, 0, NOW())
           ON CONFLICT (user_id, usage_date) DO UPDATE SET
             free_generations_used = siims_daily_usage.free_generations_used + 1,
             updated_at = NOW()`,
          [userId, usageDate],
          true
        );
      } else {
        const key = `${userId}:${usageDate}`;
        const cur = previewDailyUsage.get(key) || { freeGen: 0, freeRec: 0 };
        previewDailyUsage.set(key, { ...cur, freeGen: cur.freeGen + 1 });
      }
      const balanceAfter = await this.getBalance(userId);
      return { ok: true, usedFree: true, chargedAmount: 0, balanceAfter };
    }

    const res = await this.adjustBalance({
      userId,
      uid,
      amount: -IIRKI_GENERATION_COST,
      txType: 'generation_charge',
      description,
    });
    return {
      ok: res.ok,
      usedFree: false,
      chargedAmount: res.ok ? IIRKI_GENERATION_COST : 0,
      balanceAfter: res.balanceAfter,
      error: res.error,
    };
  },

  async refundGeneration(userId: string, uid: string, usedFree: boolean, reason: string): Promise<number> {
    const usageDate = getMoscowDateKey();
    if (usedFree) {
      if (isDatabasePersistent()) {
        await runProTalkQuery(
          `UPDATE siims_daily_usage
           SET free_generations_used = GREATEST(0, free_generations_used - 1), updated_at = NOW()
           WHERE user_id = $1 AND usage_date = $2`,
          [userId, usageDate],
          true
        );
      } else {
        const key = `${userId}:${usageDate}`;
        const cur = previewDailyUsage.get(key);
        if (cur) previewDailyUsage.set(key, { ...cur, freeGen: Math.max(0, cur.freeGen - 1) });
      }
      return this.getBalance(userId);
    }
    const res = await this.adjustBalance({
      userId,
      uid,
      amount: IIRKI_GENERATION_COST,
      txType: 'generation_refund',
      description: `Возврат за ошибку генерации: ${reason.slice(0, 140)}`,
    });
    return res.balanceAfter;
  },

  async consumeRecognition(userId: string, uid: string, description: string): Promise<ChargeResult> {
    const usageDate = getMoscowDateKey();
    const usage = await this.getDailyUsage(userId);
    if (usage.freeRecognitionsLeft > 0) {
      if (isDatabasePersistent()) {
        await runProTalkQuery(
          `INSERT INTO siims_daily_usage (user_id, usage_date, free_generations_used, free_recognitions_used, updated_at)
           VALUES ($1, $2, 0, 1, NOW())
           ON CONFLICT (user_id, usage_date) DO UPDATE SET
             free_recognitions_used = siims_daily_usage.free_recognitions_used + 1,
             updated_at = NOW()`,
          [userId, usageDate],
          true
        );
      } else {
        const key = `${userId}:${usageDate}`;
        const cur = previewDailyUsage.get(key) || { freeGen: 0, freeRec: 0 };
        previewDailyUsage.set(key, { ...cur, freeRec: cur.freeRec + 1 });
      }
      const balanceAfter = await this.getBalance(userId);
      return { ok: true, usedFree: true, chargedAmount: 0, balanceAfter };
    }

    const res = await this.adjustBalance({
      userId,
      uid,
      amount: -IIRKI_RECOGNITION_COST,
      txType: 'wardrobe_recognition',
      description,
    });
    return {
      ok: res.ok,
      usedFree: false,
      chargedAmount: res.ok ? IIRKI_RECOGNITION_COST : 0,
      balanceAfter: res.balanceAfter,
      error: res.error,
    };
  },

  async refundRecognition(userId: string, uid: string, usedFree: boolean, reason: string): Promise<void> {
    const usageDate = getMoscowDateKey();
    if (usedFree) {
      if (isDatabasePersistent()) {
        await runProTalkQuery(
          `UPDATE siims_daily_usage
           SET free_recognitions_used = GREATEST(0, free_recognitions_used - 1), updated_at = NOW()
           WHERE user_id = $1 AND usage_date = $2`,
          [userId, usageDate],
          true
        );
      } else {
        const key = `${userId}:${usageDate}`;
        const cur = previewDailyUsage.get(key);
        if (cur) previewDailyUsage.set(key, { ...cur, freeRec: Math.max(0, cur.freeRec - 1) });
      }
      return;
    }
    await this.adjustBalance({
      userId,
      uid,
      amount: IIRKI_RECOGNITION_COST,
      txType: 'wardrobe_refund',
      description: `Возврат за ошибку распознавания: ${reason.slice(0, 140)}`,
    });
  },

  async listTransactions(userId: string, limit = 100): Promise<DbTransaction[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 250);
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery(
        `SELECT id, user_id, uid, amount, balance_after, tx_type, description, meta, created_at
         FROM siims_transactions
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [userId, safeLimit],
        true
      );
      return rows.map(mapTxRow);
    }
    return previewTransactions.filter((t) => t.userId === userId).slice(0, safeLimit);
  },

  async grantReferralBonusIfEligible(newUser: DbUser, rawRefUid: string): Promise<boolean> {
    const refUid = rawRefUid.trim();
    if (!/^\d{11}$/.test(refUid) || refUid === newUser.uid) {
      return false;
    }

    if (isDatabasePersistent()) {
      const inviterRes = await runProTalkQuery<{ id: string; uid: string }>(
        `SELECT id, uid FROM siims_users WHERE uid = $1 LIMIT 1`,
        [refUid],
        true
      );
      const inviter = inviterRes.rows[0];
      if (!inviter) return false;

      const upd = await runProTalkQuery<{ id: string }>(
        `UPDATE siims_users
         SET referred_by_uid = $2, referral_bonus_granted = TRUE
         WHERE id = $1 AND referral_bonus_granted = FALSE
         RETURNING id`,
        [newUser.id, refUid],
        true
      );
      if (!upd.rows[0]) return false;

      await this.adjustBalance({
        userId: String(inviter.id),
        uid: String(inviter.uid),
        amount: IIRKI_REFERRAL_BONUS,
        txType: 'referral_bonus',
        description: `Бонус за приглашение пользователя ${newUser.displayName} (UID: ${newUser.uid})`,
        meta: { invitedUid: newUser.uid, invitedName: newUser.displayName },
      });
      return true;
    }

    const inviterId = previewStore.usersByUid.get(refUid);
    const inviter = inviterId ? previewStore.users.get(inviterId) : null;
    if (!inviter || newUser.referralBonusGranted) return false;
    newUser.referredByUid = refUid;
    newUser.referralBonusGranted = true;
    previewStore.users.set(newUser.id, newUser);
    await this.adjustBalance({
      userId: inviter.id,
      uid: inviter.uid,
      amount: IIRKI_REFERRAL_BONUS,
      txType: 'referral_bonus',
      description: `Бонус за приглашение пользователя ${newUser.displayName} (UID: ${newUser.uid})`,
      meta: { invitedUid: newUser.uid, invitedName: newUser.displayName },
    });
    return true;
  },

  async getReferralOverview(user: DbUser): Promise<ReferralOverview> {
    let referrer: ReferralProfileSummary | null = null;
    const invited: Array<ReferralProfileSummary & { bonusGranted: boolean }> = [];
    let totalEarned = 0;

    if (isDatabasePersistent()) {
      if (user.referredByUid && /^\d{11}$/.test(user.referredByUid)) {
        const refRes = await runProTalkQuery(
          `SELECT uid, display_name, avatar_url, created_at FROM siims_users WHERE uid = $1 LIMIT 1`,
          [user.referredByUid],
          true
        );
        if (refRes.rows[0]) {
          const r = refRes.rows[0];
          referrer = {
            uid: String(r.uid),
            displayName: String(r.display_name),
            avatarUrl: String(r.avatar_url || ''),
            createdAt: new Date(String(r.created_at)).toISOString(),
          };
        }
      }

      const invRes = await runProTalkQuery(
        `SELECT uid, display_name, avatar_url, created_at, referral_bonus_granted
         FROM siims_users
         WHERE referred_by_uid = $1
         ORDER BY created_at DESC
         LIMIT 200`,
        [user.uid],
        true
      );
      for (const r of invRes.rows) {
        invited.push({
          uid: String(r.uid),
          displayName: String(r.display_name),
          avatarUrl: String(r.avatar_url || ''),
          createdAt: new Date(String(r.created_at)).toISOString(),
          bonusGranted: Boolean(r.referral_bonus_granted),
        });
      }

      const earnRes = await runProTalkQuery<{ total: string }>(
        `SELECT COALESCE(SUM(amount), 0)::text AS total
         FROM siims_transactions
         WHERE user_id = $1 AND tx_type = 'referral_bonus'`,
        [user.id],
        true
      );
      totalEarned = Number(earnRes.rows[0]?.total || 0);
      return { referrer, invited, totalEarned };
    }

    if (user.referredByUid) {
      const refId = previewStore.usersByUid.get(user.referredByUid);
      const refUser = refId ? previewStore.users.get(refId) : null;
      if (refUser) {
        referrer = {
          uid: refUser.uid,
          displayName: refUser.displayName,
          avatarUrl: refUser.avatarUrl,
          createdAt: refUser.createdAt,
        };
      }
    }
    for (const u of previewStore.users.values()) {
      if (u.referredByUid === user.uid) {
        invited.push({
          uid: u.uid,
          displayName: u.displayName,
          avatarUrl: u.avatarUrl,
          createdAt: u.createdAt,
          bonusGranted: u.referralBonusGranted,
        });
      }
    }
    totalEarned = previewTransactions
      .filter((t) => t.userId === user.id && t.txType === 'referral_bonus')
      .reduce((sum, t) => sum + t.amount, 0);
    return { referrer, invited, totalEarned };
  },

  async getReferralCountsByUid(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery<{ referred_by_uid: string; cnt: string }>(
        `SELECT referred_by_uid, COUNT(*)::text AS cnt
         FROM siims_users
         WHERE referred_by_uid IS NOT NULL AND referred_by_uid <> ''
         GROUP BY referred_by_uid`,
        [],
        true
      );
      for (const r of rows) {
        counts[String(r.referred_by_uid)] = Number(r.cnt || 0);
      }
      return counts;
    }
    for (const u of previewStore.users.values()) {
      if (u.referredByUid) counts[u.referredByUid] = (counts[u.referredByUid] || 0) + 1;
    }
    return counts;
  },

  async listLogsFiltered(opts: LogFilterOptions): Promise<{ logs: DbLogEntry[]; summary: LogCostSummary }> {
    const safeLimit = Math.min(Math.max(Number(opts.limit) || 150, 1), 500);
    const sortCol =
      opts.sortBy === 'tokens_total'
        ? 'tokens_total'
        : opts.sortBy === 'rub'
          ? 'rub'
          : 'created_at';
    const sortDir = opts.sortDir === 'asc' ? 'ASC' : 'DESC';

    if (isDatabasePersistent()) {
      const clauses: string[] = [];
      const params: unknown[] = [];

      if (opts.search && opts.search.trim()) {
        params.push(`%${opts.search.trim()}%`);
        const idx = params.length;
        clauses.push(
          `(user_message ILIKE $${idx} OR bot_reply ILIKE $${idx} OR user_social_id ILIKE $${idx} OR channel_name ILIKE $${idx} OR function_error ILIKE $${idx} OR function_call_params ILIKE $${idx})`
        );
      }
      if (opts.channel && opts.channel !== 'all') {
        params.push(opts.channel.trim());
        clauses.push(`channel_name = $${params.length}`);
      }
      if (opts.uid && opts.uid.trim()) {
        params.push(`%${opts.uid.trim()}%`);
        clauses.push(`(user_social_id ILIKE $${params.length} OR channel_id ILIKE $${params.length})`);
      }
      if (opts.status === 'error') {
        clauses.push(`(function_error IS NOT NULL AND function_error <> '')`);
      } else if (opts.status === 'success') {
        clauses.push(`(function_error IS NULL OR function_error = '')`);
      }
      if (opts.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(opts.dateFrom)) {
        params.push(`${opts.dateFrom}T00:00:00+03:00`);
        clauses.push(`created_at >= $${params.length}::timestamptz`);
      }
      if (opts.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(opts.dateTo)) {
        params.push(`${opts.dateTo}T23:59:59.999+03:00`);
        clauses.push(`created_at <= $${params.length}::timestamptz`);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const sumRes = await runProTalkQuery<{
        cnt: string;
        tokens: string;
        rub_sum: string;
        err_cnt: string;
      }>(
        `SELECT COUNT(*)::text AS cnt,
                COALESCE(SUM(tokens_total), 0)::text AS tokens,
                COALESCE(SUM(rub), 0)::text AS rub_sum,
                SUM(CASE WHEN function_error IS NOT NULL AND function_error <> '' THEN 1 ELSE 0 END)::text AS err_cnt
         FROM logs ${whereSql}`,
        params,
        true
      );

      const listParams = [...params, safeLimit];
      const listRes = await runProTalkQuery(
        `SELECT id, channel_id, user_social_id, user_message, bot_reply, channel_name,
                bot_id, llm, api_key, tokens_total, tokens_in_source, tokens_out_source,
                function_error, function_call_params, server_name, tokens_user, rub, created_at
         FROM logs ${whereSql}
         ORDER BY ${sortCol} ${sortDir}
         LIMIT $${listParams.length}`,
        listParams,
        true
      );

      const count = Number(sumRes.rows[0]?.cnt || 0);
      const totalTokens = Number(sumRes.rows[0]?.tokens || 0);
      const totalRub = Number(Number(sumRes.rows[0]?.rub_sum || 0).toFixed(4));
      const errorCount = Number(sumRes.rows[0]?.err_cnt || 0);

      return {
        logs: listRes.rows.map(mapLogRow),
        summary: {
          count,
          totalTokens,
          totalRub,
          avgRub: count > 0 ? Number((totalRub / count).toFixed(4)) : 0,
          errorCount,
        },
      };
    }

    const q = (opts.search || '').trim().toLowerCase();
    const filtered = previewStore.logs.filter((l) => {
      if (q) {
        const hay = `${l.userMessage} ${l.botReply} ${l.userSocialId} ${l.channelName} ${l.functionError} ${l.functionCallParams}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (opts.channel && opts.channel !== 'all' && l.channelName !== opts.channel) return false;
      if (opts.uid && !l.userSocialId.includes(opts.uid) && !l.channelId.includes(opts.uid)) return false;
      if (opts.status === 'error' && !l.functionError) return false;
      if (opts.status === 'success' && l.functionError) return false;
      return true;
    });

    filtered.sort((a, b) => {
      const mul = sortDir === 'ASC' ? 1 : -1;
      if (opts.sortBy === 'tokens_total') return (a.tokensTotal - b.tokensTotal) * mul;
      if (opts.sortBy === 'rub') return (a.rub - b.rub) * mul;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || '')) * mul;
    });

    const totalTokens = filtered.reduce((s, r) => s + r.tokensTotal, 0);
    const totalRub = Number(filtered.reduce((s, r) => s + r.rub, 0).toFixed(4));
    const errorCount = filtered.filter((r) => Boolean(r.functionError)).length;
    return {
      logs: filtered.slice(0, safeLimit),
      summary: {
        count: filtered.length,
        totalTokens,
        totalRub,
        avgRub: filtered.length > 0 ? Number((totalRub / filtered.length).toFixed(4)) : 0,
        errorCount,
      },
    };
  },
};
