import { isDatabasePersistent } from '../../db/postgresClient.ts';
import { runProTalkQuery } from '../../db/protalkProxy.ts';
import { generateId } from '../../utils/crypto.ts';
import type {
  BeautyAnalysisReport,
  BeautyIntakeAnswers,
  DbBeautyReport,
} from './beautyTypes.ts';

const previewBeautyReports: DbBeautyReport[] = [];

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw && typeof raw === 'object') return raw as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function mapRow(r: Record<string, unknown>): DbBeautyReport {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    title: String(r.title || 'Паспорт визуального стиля'),
    selfieUrl: String(r.selfie_url || ''),
    posterImageUrl: String(r.poster_image_url || ''),
    intakeAnswers: parseJson<BeautyIntakeAnswers>(r.intake_answers, {
      photoChecklist: { frontFace: true, daylight: true, noFilters: true, neutralWhiteBalance: true },
      hair: { density: '', texture: '', naturalStyling: '' },
      skin: { tightness: '', oilShine: '', sensitivity: '', acneOrPigmentation: '', allergiesOrTreatment: '' },
    }),
    reportData: parseJson<BeautyAnalysisReport>(r.report_data, {} as BeautyAnalysisReport),
    source: r.source === 'protalk' ? 'protalk' : 'preview',
    aspectRatio: String(r.aspect_ratio || '3:4'),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : new Date().toISOString(),
  };
}

export const beautyRepo = {
  async listReports(userId: string): Promise<DbBeautyReport[]> {
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery(
        `SELECT id, user_id, title, selfie_url, poster_image_url, intake_answers, report_data, source, aspect_ratio, created_at
         FROM siims_beauty_reports
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT 30`,
        [userId]
      );
      return rows.map(mapRow);
    }
    return previewBeautyReports
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getReportById(userId: string, id: string): Promise<DbBeautyReport | null> {
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery(
        `SELECT id, user_id, title, selfie_url, poster_image_url, intake_answers, report_data, source, aspect_ratio, created_at
         FROM siims_beauty_reports
         WHERE user_id = $1 AND id = $2
         LIMIT 1`,
        [userId, id]
      );
      return rows[0] ? mapRow(rows[0]) : null;
    }
    return previewBeautyReports.find((r) => r.userId === userId && r.id === id) || null;
  },

  async createReport(input: {
    userId: string;
    title: string;
    selfieUrl: string;
    posterImageUrl: string;
    intakeAnswers: BeautyIntakeAnswers;
    reportData: BeautyAnalysisReport;
    source: 'protalk' | 'preview';
    aspectRatio: string;
  }): Promise<DbBeautyReport> {
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery(
        `INSERT INTO siims_beauty_reports (user_id, title, selfie_url, poster_image_url, intake_answers, report_data, source, aspect_ratio)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8)
         RETURNING id, user_id, title, selfie_url, poster_image_url, intake_answers, report_data, source, aspect_ratio, created_at`,
        [
          input.userId,
          input.title,
          input.selfieUrl,
          input.posterImageUrl,
          JSON.stringify(input.intakeAnswers),
          JSON.stringify(input.reportData),
          input.source,
          input.aspectRatio,
        ]
      );
      return mapRow(rows[0]);
    }
    const created: DbBeautyReport = {
      id: generateId(),
      userId: input.userId,
      title: input.title,
      selfieUrl: input.selfieUrl,
      posterImageUrl: input.posterImageUrl,
      intakeAnswers: input.intakeAnswers,
      reportData: input.reportData,
      source: input.source,
      aspectRatio: input.aspectRatio,
      createdAt: new Date().toISOString(),
    };
    previewBeautyReports.unshift(created);
    return created;
  },

  async updatePosterUrl(userId: string, id: string, posterImageUrl: string): Promise<DbBeautyReport | null> {
    if (isDatabasePersistent()) {
      const { rows } = await runProTalkQuery(
        `UPDATE siims_beauty_reports
         SET poster_image_url = $3
         WHERE user_id = $1 AND id = $2
         RETURNING id, user_id, title, selfie_url, poster_image_url, intake_answers, report_data, source, aspect_ratio, created_at`,
        [userId, id, posterImageUrl]
      );
      return rows[0] ? mapRow(rows[0]) : null;
    }
    const found = previewBeautyReports.find((r) => r.userId === userId && r.id === id);
    if (!found) return null;
    found.posterImageUrl = posterImageUrl;
    return found;
  },

  async deleteReport(userId: string, id: string): Promise<boolean> {
    if (isDatabasePersistent()) {
      const { rowCount } = await runProTalkQuery(
        `DELETE FROM siims_beauty_reports WHERE user_id = $1 AND id = $2`,
        [userId, id]
      );
      return rowCount > 0;
    }
    const idx = previewBeautyReports.findIndex((r) => r.userId === userId && r.id === id);
    if (idx < 0) return false;
    previewBeautyReports.splice(idx, 1);
    return true;
  },
};
