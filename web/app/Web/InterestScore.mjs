// @ts-check
/** @namespace Mindstream_Web_InterestScore  @description DI-managed Mindstream module. */
export default class Mindstream_Web_InterestScore {
  /**
 * @param {object} deps
 * @param {Mindstream_Web_Attention$} deps.attention
 */
constructor({ attention }) {
    let initialized = false;
    let dimension = null;
    const embeddings = new Map();
    /**
 * @param {number} publicationId
 * @returns {readonly number[]}
 */
const ensure = (publicationId) => { const value = embeddings.get(publicationId); if (!value) throw new Error(`Missing scoring vector for publication ${publicationId ?? 'unknown'}.`); return value; };
    /** @param {readonly Mindstream_Shared_Api_ScoringVectors_Item[]} items */
this.setScoringVectors = function (items = []) { for (const item of items) embeddings.set(item.publicationId, item.vector); };
    /** @param {readonly Mindstream_Shared_Api_ScoringVectors_Item[]} items */
    this.init = function ({ dim }) {
      if (initialized) {
        if (dim !== dimension) throw new Error(`Interest scoring is already initialized for dimension ${dimension}.`);
        return;
      }
      attention.init({ dim });
      dimension = dim;
      initialized = true;
    };
    this.initAttention = function (items) {
      this.setScoringVectors(items);
      const sample = items?.[0]?.vector;
      if (!sample) throw new Error('Scoring-vector payload is empty.');
      this.init({ dim: sample.length });
    };
    /**
 * @param {Mindstream_Shared_Api_Feed_Item} item
 * @returns {unknown}
 */
this.scoreItem = (item) => { const vector = embeddings.get(item.id); return vector ? attention.scorePublication(vector) : null; };
    /**
 * @param {number} pubId
 * @returns {unknown}
 */
this.getScore = (pubId) => attention.getScore(pubId);
    /**
 * @returns {unknown}
 */
this.hasInterestProfile = () => attention.hasInterestProfile();
    /**
 * @param {{type: string, pubId: number}} payload
 * @param {Mindstream_Shared_Api_Feed_Item} item
 * @param {{items?: readonly Mindstream_Shared_Api_Feed_Item[]}} options
 * @returns {unknown}
 */
this.recordAttention = (payload, item, options = {}) => {
      const { items = [] } = options;
      return attention.recordAttention(payload, ensure(item.id), { visiblePublications: items.map((entry) => ({ pubId: entry.id, embedding: embeddings.get(entry.id) })).filter((entry) => entry.embedding) });
    };
  }
}

export const __deps__ = Object.freeze({
  default: {
    attention: 'Mindstream_Web_Attention$',
  },
});
