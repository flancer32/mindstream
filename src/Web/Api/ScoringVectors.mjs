// @ts-check
/**
 * @namespace Mindstream_Back_Web_Api_ScoringVectors
 * @description Handles bounded reads of publication scoring vectors.
 */
export default class Mindstream_Back_Web_Api_ScoringVectors {
  /**
   * @param {object} deps
   * @param {Mindstream_Back_Storage_Database$} deps.database
   * @param {Mindstream_Back_Logger$} deps.logger
   * @param {Mindstream_Shared_Api_ScoringVectors$} deps.scoringVectors
   * @param {{code200_Ok: (response: object) => void}} deps.respond
   */
  constructor({ database, logger, scoringVectors, respond }) {
    const NAMESPACE = 'Mindstream_Back_Web_Api_ScoringVectors';
    const MAX_PUBLICATION_IDS = 50;

    /** @param {unknown} value @param {string} name @returns {number[]} */
    const normalizeVector = (value, name) => {
      const source = Array.isArray(value)
        ? value
        : typeof value === 'string'
          ? value.trim().replace(/^\[|\]$/gu, '').split(',').map((part) => part.trim())
          : null;
      if (!source || source.length !== 1536) throw new Error(`${name} must contain exactly 1536 components.`);
      const vector = source.map((entry) => {
        const number = Math.fround(Number(entry));
        if (!Number.isFinite(number)) throw new Error(`${name} must contain only finite numbers.`);
        return number;
      });
      if (!Math.hypot(...vector)) throw new Error(`${name} must have a non-zero norm.`);
      return vector;
    };

    /** @param {unknown} err @returns {Error} */
    const ensureError = (err) => err instanceof Error ? err : new Error(String(err));

    /** @param {number[]} publicationIds @returns {Promise<Mindstream_Shared_Api_ScoringVectors_Response>} */
    this.getScoringVectors = async function (publicationIds) {
      const request = scoringVectors.createRequest({ publicationIds });
      const ids = request.publicationIds;
      if (!ids.length) return scoringVectors.createResponse({ items: [] });

      const knex = database.get();
      const rows = await knex('mindstream_publication as p')
        .leftJoin('mindstream_summary as s', 'p.id', 's.publication_id')
        .leftJoin('mindstream_embedding as e', 'p.id', 'e.publication_id')
        .join('mindstream_source as src', 'p.source_id', 'src.id')
        .select(
          'p.id as id',
          'p.status as status',
          's.annotation as annotation',
          's.overview as overview',
          'e.annotation_embedding as annotation_embedding',
          'e.overview_embedding as overview_embedding',
          knex.raw("md5(coalesce(e.overview_embedding::text, '') || ':' || coalesce(e.annotation_embedding::text, '')) as scoring_vector_revision")
        )
        .whereIn('p.id', ids)
        .whereNotNull('p.rss_published_at')
        .where('p.rss_published_at', '>', knex.raw("to_char((CURRENT_TIMESTAMP - INTERVAL '100 days') AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"')"))
        .orderBy('p.rss_published_at', 'desc')
        .orderBy('p.id', 'desc')
        .limit(MAX_PUBLICATION_IDS);

      const items = (rows ?? []).map((/** @type {Record<string, unknown>} */ row) => {
        if (!row || typeof row !== 'object') throw new Error('Scoring-vector row is invalid.');
        const publicationId = Number(row.id);
        if (!Number.isSafeInteger(publicationId) || publicationId <= 0) {
          throw new Error('Scoring-vector publication ID must be a positive safe integer.');
        }
        if (row.status !== 'embedding_done') return null;
        if (typeof row.annotation !== 'string' || !row.annotation.trim() || typeof row.overview !== 'string' || !row.overview.trim()) {
          throw new Error(`Claimed-ready publication ${publicationId} has missing summary artifacts.`);
        }
        const revision = row.scoring_vector_revision;
        if (typeof revision !== 'string' || !revision.trim()) throw new Error('Scoring-vector revision is invalid.');
        normalizeVector(row.annotation_embedding, 'Annotation embedding');
        const vector = normalizeVector(row.overview_embedding, 'Overview embedding');
        return { publicationId, revision, vector };
      }).filter(Boolean);
      return scoringVectors.createResponse({ items });
    };

    /** @param {object} params @param {unknown} params.req @param {unknown} params.res @returns {Promise<boolean>} */
    this.handle = async function ({ req, res }) {
      try {
        const request = /** @type {{url?: string}} */ (req ?? {});
        const queryString = String(request.url ?? '').split('?', 2)[1] ?? '';
        const rawIds = new Map(queryString.split('&').filter(Boolean).map((part) => {
          const [key, ...values] = part.split('=');
          return [decodeURIComponent(key), decodeURIComponent(values.join('='))];
        })).get('ids');
        if (!rawIds) throw new Error('Scoring-vectors request requires publication IDs.');
        const rawParts = rawIds.split(',');
        if (rawParts.length > MAX_PUBLICATION_IDS) throw new Error(`Scoring-vectors request supports at most ${MAX_PUBLICATION_IDS} IDs.`);
        const publicationIds = rawParts.map((part) => {
          if (!/^\d+$/u.test(part)) throw new Error('Scoring-vector publication IDs must be positive integers.');
          return Number(part);
        });
        const payload = await this.getScoringVectors(publicationIds);
        respond.code200_Ok({ res, headers: { 'content-type': 'application/json' }, body: payload });
        return true;
      } catch (err) {
        const error = ensureError(err);
        logger.exception(NAMESPACE, error);
        throw error;
      }
    };
  }
}

export const __deps__ = Object.freeze({
  default: Object.freeze({
    database: 'Mindstream_Back_Storage_Database$',
    logger: 'Mindstream_Back_Logger$',
    scoringVectors: 'Mindstream_Shared_Api_ScoringVectors$',
    respond: 'TeqFw_Web_Back_Helper_Respond$',
  }),
});
