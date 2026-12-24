import {
  DEFAULT_LOCAL_ASSETS,
  DEFAULT_PROMPTS,
  resolveUserRole,
  type DbAsset,
  type DbLogEntry,
  type DbLook,
  type DbPrompt,
  type DbResetToken,
  type DbUser,
  type DbWardrobeItem,
} from './postgresSchema.ts';
import { initProTalkProxySchema, isProTalkProxyConfigured, runProTalkQuery } from './protalkProxy.ts';
import { previewStore } from './previewStore.ts';
import { generateId, generateNumericUid } from '../utils/crypto.ts';
import { computeCostRub, IIRKI_SIGNUP_BONUS } from '../config/constants.ts';

type DbMode = 'protalk-proxy' | 'preview';

let mode: DbMode = 'preview';

async function execQuery<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<{ rows: T[]; rowCount: number }> {
  if (mode === 'protalk-proxy') {
    return runProTalkQuery<T>(sql, params, true);
  }
  throw new Error('База данных работает в режиме предпросмотра.');
}

function parseJsonArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapUserRow(r: Record<string, unknown>): DbUser {
  const uid = r.uid ? String(r.uid) : '';
  return {
    id: String(r.id),
    uid,
    role: resolveUserRole(uid, r.role ? String(r.role) : null),
    email: String(r.email),
    displayName: String(r.display_name),
    passwordHash: String(r.password_hash),
    avatarUrl: String(r.avatar_url || ''),
    balanceIirki: r.balance_iirki !== undefined && r.balance_iirki !== null ? Number(r.balance_iirki) : IIRKI_SIGNUP_BONUS,
    referredByUid: r.referred_by_uid ? String(r.referred_by_uid) : null,
    referralBonusGranted: Boolean(r.referral_bonus_granted),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

function mapItemRow(r: Record<string, unknown>): DbWardrobeItem {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    title: String(r.title),
    category: String(r.category) as DbWardrobeItem['category'],
    imageUrl: String(r.image_url),
    color: String(r.color || ''),
    season: String(r.season || 'Всесезонный'),
    brand: String(r.brand || ''),
    aiDescription: String(r.ai_description || ''),
    aiTags: parseJsonArray<string>(r.ai_tags),
    recognitionSource: r.recognition_source === 'protalk' ? 'protalk' : 'preview',
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

function mapLookRow(r: Record<string, unknown>): DbLook {
  let collageConfig: Record<string, unknown> = {};
  if (r.collage_config && typeof r.collage_config === 'object') {
    collageConfig = r.collage_config as Record<string, unknown>;
  } else if (typeof r.collage_config === 'string') {
    try {
      collageConfig = JSON.parse(r.collage_config) as Record<string, unknown>;
    } catch {
      collageConfig = {};
    }
  }
  return {
    id: String(r.id),
    userId: String(r.user_id),
    title: String(r.title),
    occasion: String(r.occasion || ''),
    avatarUrl: String(r.avatar_url || ''),
    itemIds: parseJsonArray<string>(r.item_ids).map(String),
    makeupNote: String(r.makeup_note || ''),
    hairstyleNote: String(r.hairstyle_note || ''),
    resultImageUrl: String(r.result_image_url),
    stylistSummary: String(r.stylist_summary || ''),
    generationSource: r.generation_source === 'protalk' ? 'protalk' : 'preview',
    aiModel: r.ai_model ? String(r.ai_model) : '829',
    aspectRatio: r.aspect_ratio ? String(r.aspect_ratio) : '4:5',
    backgroundMode: r.background_mode ? String(r.background_mode) : 'opaque',
    outputFormat: r.output_format ? String(r.output_format) : 'jpg',
    collageConfig,
    taskId: r.task_id ? String(r.task_id) : '',
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

function mapPromptRow(r: Record<string, unknown>): DbPrompt {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    category: String(r.category || 'general'),
    promptTemplate: String(r.prompt_template || ''),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

function mapAssetRow(r: Record<string, unknown>): DbAsset {
  return {
    id: String(r.id),
    assetKey: String(r.asset_key),
    filename: String(r.filename),
    url: String(r.url),
    localPath: String(r.local_path),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

function mapLogRow(r: Record<string, unknown>): DbLogEntry {
  const tokensTotal = Number(r.tokens_total || 0);
  const rubVal = r.rub !== undefined && r.rub !== null ? Number(r.rub) : computeCostRub(tokensTotal);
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
    rub: Number.isFinite(rubVal) ? Number(rubVal.toFixed(4)) : computeCostRub(tokensTotal),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : undefined,
  };
}

async function seedDefaults(): Promise<void> {
  for (const p of DEFAULT_PROMPTS) {
    await execQuery(
      `INSERT INTO siims_prompts (slug, title, category, prompt_template)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO NOTHING`,
      [p.slug, p.title, p.category, p.promptTemplate]
    );
  }
  for (const a of DEFAULT_LOCAL_ASSETS) {
    await execQuery(
      `INSERT INTO siims_assets (asset_key, filename, url, local_path)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (asset_key) DO NOTHING`,
      [a.assetKey, a.filename, a.url, '']
    );
  }
}

export async function initDatabase(): Promise<DbMode> {
  if (isProTalkProxyConfigured()) {
    try {
      await initProTalkProxySchema();
      mode = 'protalk-proxy';
      await seedDefaults();
      return mode;
    } catch (err) {
      console.error('Ошибка подключения к ProTalk HTTP Proxy DB, активен режим предпросмотра:', err);
    }
  }

  mode = 'preview';
  return mode;
}

export function getActiveDbMode(): DbMode {
  return mode;
}

export function isDatabasePersistent(): boolean {
  return mode === 'protalk-proxy';
}

export const dbRepository = {
  async recordFileStorage(record: {
    filename: string;
    url: string;
    mimeType: string;
    sizeBytes: number;
    sizeFormatted: string;
    targetTable: string;
    targetColumn: string;
  }): Promise<void> {
    if (!isDatabasePersistent()) return;
    await execQuery(
      `INSERT INTO file_storage (folder_id, filename, url, mime_type, size_bytes, size_formatted, preserve_alpha, target_table, target_column)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        null,
        record.filename,
        record.url,
        record.mimeType,
        record.sizeBytes,
        record.sizeFormatted,
        true,
        record.targetTable,
        record.targetColumn,
      ]
    );
  },

  async ensureUserUid(user: DbUser): Promise<DbUser> {
    if (user.uid && /^\d{11}$/.test(user.uid)) {
      const normalizedRole = resolveUserRole(user.uid, user.role);
      return normalizedRole === user.role ? user : { ...user, role: normalizedRole };
    }
    const newUid = await this.generateUniqueUid();
    const role = resolveUserRole(newUid, user.role);
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `UPDATE siims_users SET uid = $2, role = $3 WHERE id = $1
         RETURNING id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at`,
        [user.id, newUid, role]
      );
      return rows[0] ? mapUserRow(rows[0]) : { ...user, uid: newUid, role };
    }
    const updated = { ...user, uid: newUid, role };
    previewStore.users.set(user.id, updated);
    previewStore.usersByUid.set(newUid, user.id);
    return updated;
  },

  async generateUniqueUid(): Promise<string> {
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = generateNumericUid();
      const existing = await this.findUserByUid(candidate);
      if (!existing) return candidate;
    }
    return generateNumericUid();
  },

  async findUserByEmail(email: string): Promise<DbUser | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        'SELECT id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at FROM siims_users WHERE email = $1 LIMIT 1',
        [email]
      );
      return rows[0] ? this.ensureUserUid(mapUserRow(rows[0])) : null;
    }
    const id = previewStore.usersByEmail.get(email);
    const user = id ? previewStore.users.get(id) ?? null : null;
    return user ? this.ensureUserUid(user) : null;
  },

  async findUserById(id: string): Promise<DbUser | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        'SELECT id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at FROM siims_users WHERE id = $1 LIMIT 1',
        [id]
      );
      return rows[0] ? this.ensureUserUid(mapUserRow(rows[0])) : null;
    }
    const user = previewStore.users.get(id) ?? null;
    return user ? this.ensureUserUid(user) : null;
  },

  async findUserByUid(uid: string): Promise<DbUser | null> {
    if (!/^\d{11}$/.test(uid)) return null;
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        'SELECT id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at FROM siims_users WHERE uid = $1 LIMIT 1',
        [uid]
      );
      return rows[0] ? mapUserRow(rows[0]) : null;
    }
    const id = previewStore.usersByUid.get(uid);
    return id ? previewStore.users.get(id) ?? null : null;
  },

  async listAllUsers(): Promise<DbUser[]> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        'SELECT id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at FROM siims_users ORDER BY created_at DESC LIMIT 200'
      );
      return rows.map(mapUserRow);
    }
    return Array.from(previewStore.users.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createUser(
    input: Omit<DbUser, 'id' | 'createdAt' | 'role' | 'balanceIirki' | 'referredByUid' | 'referralBonusGranted'> & {
      role?: DbUser['role'];
      balanceIirki?: number;
    }
  ): Promise<DbUser> {
    const uid = input.uid && /^\d{11}$/.test(input.uid) ? input.uid : await this.generateUniqueUid();
    const role = resolveUserRole(uid, input.role ?? null);
    const startBalance = input.balanceIirki ?? IIRKI_SIGNUP_BONUS;
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `INSERT INTO siims_users (uid, role, email, display_name, password_hash, avatar_url, balance_iirki)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at`,
        [uid, role, input.email, input.displayName, input.passwordHash, input.avatarUrl, startBalance]
      );
      return mapUserRow(rows[0]);
    }
    const user: DbUser = {
      ...input,
      uid,
      role,
      balanceIirki: startBalance,
      referredByUid: null,
      referralBonusGranted: false,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    previewStore.users.set(user.id, user);
    previewStore.usersByEmail.set(user.email, user.id);
    previewStore.usersByUid.set(user.uid, user.id);
    previewStore.seedStarterItemsForUser(user.id);
    return user;
  },

  async updateUserProfile(id: string, displayName: string, avatarUrl: string): Promise<DbUser | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `UPDATE siims_users SET display_name = $2, avatar_url = $3
         WHERE id = $1
         RETURNING id, uid, role, email, display_name, password_hash, avatar_url, balance_iirki, referred_by_uid, referral_bonus_granted, created_at`,
        [id, displayName, avatarUrl]
      );
      return rows[0] ? mapUserRow(rows[0]) : null;
    }
    const existing = previewStore.users.get(id);
    if (!existing) return null;
    const updated = { ...existing, displayName, avatarUrl };
    previewStore.users.set(id, updated);
    return updated;
  },

  async updateUserPassword(id: string, passwordHash: string): Promise<void> {
    if (isDatabasePersistent()) {
      await execQuery('UPDATE siims_users SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
      return;
    }
    const existing = previewStore.users.get(id);
    if (existing) {
      previewStore.users.set(id, { ...existing, passwordHash });
    }
  },

  async createResetToken(input: Omit<DbResetToken, 'id'>): Promise<void> {
    if (isDatabasePersistent()) {
      await execQuery(
        `INSERT INTO siims_password_resets (user_id, token_hash, expires_at, used)
         VALUES ($1, $2, $3, $4)`,
        [input.userId, input.tokenHash, input.expiresAt, input.used]
      );
      return;
    }
    previewStore.resets.set(input.tokenHash, { ...input, id: generateId() });
  },

  async consumeResetToken(tokenHash: string): Promise<DbResetToken | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `UPDATE siims_password_resets
         SET used = TRUE
         WHERE token_hash = $1 AND used = FALSE AND expires_at > NOW()
         RETURNING id, user_id, token_hash, expires_at, used`,
        [tokenHash]
      );
      const r = rows[0];
      if (!r) return null;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        tokenHash: String(r.token_hash),
        expiresAt: new Date(String(r.expires_at)).toISOString(),
        used: Boolean(r.used),
      };
    }
    const found = previewStore.resets.get(tokenHash);
    if (!found || found.used || Date.now() > new Date(found.expiresAt).getTime()) {
      return null;
    }
    found.used = true;
    return found;
  },

  async listWardrobeItems(userId: string): Promise<DbWardrobeItem[]> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `SELECT id, user_id, title, category, image_url, color, season, brand, ai_description, ai_tags, recognition_source, created_at
         FROM siims_wardrobe_items WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId]
      );
      return rows.map(mapItemRow);
    }
    return Array.from(previewStore.items.values())
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createWardrobeItem(input: Omit<DbWardrobeItem, 'id' | 'createdAt'>): Promise<DbWardrobeItem> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `INSERT INTO siims_wardrobe_items (user_id, title, category, image_url, color, season, brand, ai_description, ai_tags, recognition_source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
         RETURNING id, user_id, title, category, image_url, color, season, brand, ai_description, ai_tags, recognition_source, created_at`,
        [
          input.userId,
          input.title,
          input.category,
          input.imageUrl,
          input.color,
          input.season,
          input.brand,
          input.aiDescription,
          JSON.stringify(input.aiTags),
          input.recognitionSource,
        ]
      );
      return mapItemRow(rows[0]);
    }
    const item: DbWardrobeItem = {
      ...input,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    previewStore.items.set(item.id, item);
    return item;
  },

  async updateWardrobeItem(userId: string, itemId: string, patch: Partial<DbWardrobeItem>): Promise<DbWardrobeItem | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `UPDATE siims_wardrobe_items
         SET title = COALESCE($3, title),
             category = COALESCE($4, category),
             color = COALESCE($5, color),
             season = COALESCE($6, season),
             brand = COALESCE($7, brand),
             ai_description = COALESCE($8, ai_description),
             ai_tags = COALESCE($9::jsonb, ai_tags),
             recognition_source = COALESCE($10, recognition_source)
         WHERE id = $1 AND user_id = $2
         RETURNING id, user_id, title, category, image_url, color, season, brand, ai_description, ai_tags, recognition_source, created_at`,
        [
          itemId,
          userId,
          patch.title ?? null,
          patch.category ?? null,
          patch.color ?? null,
          patch.season ?? null,
          patch.brand ?? null,
          patch.aiDescription ?? null,
          patch.aiTags ? JSON.stringify(patch.aiTags) : null,
          patch.recognitionSource ?? null,
        ]
      );
      return rows[0] ? mapItemRow(rows[0]) : null;
    }
    const existing = previewStore.items.get(itemId);
    if (!existing || existing.userId !== userId) return null;
    const updated: DbWardrobeItem = { ...existing, ...patch, id: existing.id, userId: existing.userId };
    previewStore.items.set(itemId, updated);
    return updated;
  },

  async deleteWardrobeItem(userId: string, itemId: string): Promise<boolean> {
    if (isDatabasePersistent()) {
      const result = await execQuery('DELETE FROM siims_wardrobe_items WHERE id = $1 AND user_id = $2', [itemId, userId]);
      return result.rowCount > 0;
    }
    const existing = previewStore.items.get(itemId);
    if (!existing || existing.userId !== userId) return false;
    previewStore.items.delete(itemId);
    return true;
  },

  async listLooks(userId: string): Promise<DbLook[]> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `SELECT id, user_id, title, occasion, avatar_url, item_ids, makeup_note, hairstyle_note, result_image_url, stylist_summary, generation_source, ai_model, aspect_ratio, background_mode, output_format, collage_config, task_id, created_at
         FROM siims_looks WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId]
      );
      return rows.map(mapLookRow);
    }
    return Array.from(previewStore.looks.values())
      .filter((l) => l.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createLook(input: Omit<DbLook, 'id' | 'createdAt'>): Promise<DbLook> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `INSERT INTO siims_looks (user_id, title, occasion, avatar_url, item_ids, makeup_note, hairstyle_note, result_image_url, stylist_summary, generation_source, ai_model, aspect_ratio, background_mode, output_format, collage_config, task_id)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16)
         RETURNING id, user_id, title, occasion, avatar_url, item_ids, makeup_note, hairstyle_note, result_image_url, stylist_summary, generation_source, ai_model, aspect_ratio, background_mode, output_format, collage_config, task_id, created_at`,
        [
          input.userId,
          input.title,
          input.occasion,
          input.avatarUrl,
          JSON.stringify(input.itemIds),
          input.makeupNote,
          input.hairstyleNote,
          input.resultImageUrl,
          input.stylistSummary,
          input.generationSource,
          input.aiModel || '829',
          input.aspectRatio || '4:5',
          input.backgroundMode || 'opaque',
          input.outputFormat || 'jpg',
          JSON.stringify(input.collageConfig || {}),
          input.taskId || '',
        ]
      );
      return mapLookRow(rows[0]);
    }
    const look: DbLook = {
      ...input,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    previewStore.looks.set(look.id, look);
    return look;
  },

  async deleteLook(userId: string, lookId: string): Promise<boolean> {
    if (isDatabasePersistent()) {
      const result = await execQuery('DELETE FROM siims_looks WHERE id = $1 AND user_id = $2', [lookId, userId]);
      return result.rowCount > 0;
    }
    const existing = previewStore.looks.get(lookId);
    if (!existing || existing.userId !== userId) return false;
    previewStore.looks.delete(lookId);
    return true;
  },

  async listPrompts(): Promise<DbPrompt[]> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `SELECT id, slug, title, category, prompt_template, updated_at FROM siims_prompts ORDER BY slug ASC`
      );
      return rows.map(mapPromptRow);
    }
    return Array.from(previewStore.prompts.values()).sort((a, b) => a.slug.localeCompare(b.slug));
  },

  async getPromptBySlug(slug: string): Promise<DbPrompt | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `SELECT id, slug, title, category, prompt_template, updated_at FROM siims_prompts WHERE slug = $1 LIMIT 1`,
        [slug]
      );
      return rows[0] ? mapPromptRow(rows[0]) : null;
    }
    return previewStore.prompts.get(slug) ?? null;
  },

  async upsertPrompt(input: {
    slug: string;
    title: string;
    category: string;
    promptTemplate: string;
  }): Promise<DbPrompt> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `INSERT INTO siims_prompts (slug, title, category, prompt_template, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title,
           category = EXCLUDED.category,
           prompt_template = EXCLUDED.prompt_template,
           updated_at = NOW()
         RETURNING id, slug, title, category, prompt_template, updated_at`,
        [input.slug, input.title, input.category, input.promptTemplate]
      );
      return mapPromptRow(rows[0]);
    }
    const existing = previewStore.prompts.get(input.slug);
    const updated: DbPrompt = {
      id: existing?.id || generateId(),
      slug: input.slug,
      title: input.title,
      category: input.category,
      promptTemplate: input.promptTemplate,
      updatedAt: new Date().toISOString(),
    };
    previewStore.prompts.set(input.slug, updated);
    return updated;
  },

  async deletePrompt(slug: string): Promise<boolean> {
    if (isDatabasePersistent()) {
      const result = await execQuery('DELETE FROM siims_prompts WHERE slug = $1', [slug]);
      return result.rowCount > 0;
    }
    return previewStore.prompts.delete(slug);
  },

  async listAssets(): Promise<DbAsset[]> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `SELECT id, asset_key, filename, url, local_path, updated_at FROM siims_assets ORDER BY asset_key ASC`
      );
      return rows.map(mapAssetRow);
    }
    return Array.from(previewStore.assets.values()).sort((a, b) => a.assetKey.localeCompare(b.assetKey));
  },

  async getAssetUrlMap(): Promise<Record<string, string>> {
    const assets = await this.listAssets();
    const map: Record<string, string> = {};
    for (const def of DEFAULT_LOCAL_ASSETS) {
      map[def.assetKey] = def.url;
    }
    for (const asset of assets) {
      if (asset.url) map[asset.assetKey] = asset.url;
    }
    return map;
  },

  async upsertAsset(input: {
    assetKey: string;
    filename: string;
    url: string;
    localPath: string;
  }): Promise<DbAsset> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(
        `INSERT INTO siims_assets (asset_key, filename, url, local_path, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (asset_key) DO UPDATE SET
           filename = EXCLUDED.filename,
           url = EXCLUDED.url,
           local_path = EXCLUDED.local_path,
           updated_at = NOW()
         RETURNING id, asset_key, filename, url, local_path, updated_at`,
        [input.assetKey, input.filename, input.url, input.localPath]
      );
      return mapAssetRow(rows[0]);
    }
    const existing = previewStore.assets.get(input.assetKey);
    const updated: DbAsset = {
      id: existing?.id || generateId(),
      assetKey: input.assetKey,
      filename: input.filename,
      url: input.url,
      localPath: input.localPath,
      updatedAt: new Date().toISOString(),
    };
    previewStore.assets.set(input.assetKey, updated);
    return updated;
  },

  async deleteAsset(assetKey: string): Promise<boolean> {
    if (isDatabasePersistent()) {
      const result = await execQuery('DELETE FROM siims_assets WHERE asset_key = $1', [assetKey]);
      return result.rowCount > 0;
    }
    return previewStore.assets.delete(assetKey);
  },

  async getSetting(key: string): Promise<string | null> {
    if (isDatabasePersistent()) {
      const { rows } = await execQuery(`SELECT value FROM siims_settings WHERE key = $1 LIMIT 1`, [key]);
      return rows[0]?.value !== undefined ? String(rows[0].value) : null;
    }
    return previewStore.settings.get(key) ?? null;
  },

  async setSetting(key: string, value: string): Promise<void> {
    if (isDatabasePersistent()) {
      await execQuery(
        `INSERT INTO siims_settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [key, value]
      );
      return;
    }
    previewStore.settings.set(key, value);
  },

  async insertLog(entry: DbLogEntry): Promise<void> {
    const rubCost = Number.isFinite(entry.rub) ? entry.rub : computeCostRub(entry.tokensTotal);
    if (isDatabasePersistent()) {
      await execQuery(
        `INSERT INTO logs (
          channel_id, user_social_id, user_message, bot_reply, channel_name,
          bot_id, llm, api_key, tokens_total, tokens_in_source, tokens_out_source,
          function_error, function_call_params, server_name, tokens_user, rub
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          entry.channelId,
          entry.userSocialId,
          entry.userMessage,
          entry.botReply,
          entry.channelName,
          entry.botId,
          entry.llm,
          entry.apiKey,
          entry.tokensTotal,
          entry.tokensInSource,
          entry.tokensOutSource,
          entry.functionError,
          entry.functionCallParams,
          entry.serverName,
          entry.tokensUser,
          rubCost,
        ]
      );
      return;
    }
    previewStore.logs.unshift({
      ...entry,
      rub: rubCost,
      id: generateId(),
      createdAt: new Date().toISOString(),
    });
    if (previewStore.logs.length > 300) {
      previewStore.logs.length = 300;
    }
  },

  async listLogs(limit = 100, search = ''): Promise<DbLogEntry[]> {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 250);
    const trimmed = search.trim();
    if (isDatabasePersistent()) {
      if (trimmed) {
        const pattern = `%${trimmed}%`;
        const { rows } = await execQuery(
          `SELECT id, channel_id, user_social_id, user_message, bot_reply, channel_name,
                  bot_id, llm, api_key, tokens_total, tokens_in_source, tokens_out_source,
                  function_error, function_call_params, server_name, tokens_user, rub, created_at
           FROM logs
           WHERE user_message ILIKE $1 OR bot_reply ILIKE $1 OR user_social_id ILIKE $1 OR channel_name ILIKE $1 OR function_error ILIKE $1
           ORDER BY created_at DESC
           LIMIT $2`,
          [pattern, safeLimit]
        );
        return rows.map(mapLogRow);
      }
      const { rows } = await execQuery(
        `SELECT id, channel_id, user_social_id, user_message, bot_reply, channel_name,
                bot_id, llm, api_key, tokens_total, tokens_in_source, tokens_out_source,
                function_error, function_call_params, server_name, tokens_user, rub, created_at
         FROM logs
         ORDER BY created_at DESC
         LIMIT $1`,
        [safeLimit]
      );
      return rows.map(mapLogRow);
    }

    const q = trimmed.toLowerCase();
    return previewStore.logs
      .filter((l) => {
        if (!q) return true;
        return (
          l.userMessage.toLowerCase().includes(q) ||
          l.botReply.toLowerCase().includes(q) ||
          l.userSocialId.toLowerCase().includes(q) ||
          l.channelName.toLowerCase().includes(q) ||
          l.functionError.toLowerCase().includes(q)
        );
      })
      .slice(0, safeLimit);
  },

  async getStats(): Promise<{ users: number; logs: number; prompts: number; assets: number }> {
    if (isDatabasePersistent()) {
      const [u, l, p, a] = await Promise.all([
        execQuery<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM siims_users'),
        execQuery<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM logs'),
        execQuery<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM siims_prompts'),
        execQuery<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM siims_assets'),
      ]);
      return {
        users: Number(u.rows[0]?.cnt || 0),
        logs: Number(l.rows[0]?.cnt || 0),
        prompts: Number(p.rows[0]?.cnt || 0),
        assets: Number(a.rows[0]?.cnt || 0),
      };
    }
    return {
      users: previewStore.users.size,
      logs: previewStore.logs.length,
      prompts: previewStore.prompts.size,
      assets: previewStore.assets.size,
    };
  },
};
