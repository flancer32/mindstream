// @ts-check
/**
 * @namespace Mindstream_Web_Transport_Feed
 * @description Fetches and validates feed pages at the browser HTTP boundary.
 */
export default class Mindstream_Web_Transport_Feed {
  /**
   * @param {object} deps
   * @param {Mindstream_Web_Platform_Browser$} deps.browser
   * @param {Mindstream_Shared_Api_Feed$} deps.feed
 * @param {Mindstream_Shared_Api_ScoringVectors$} deps.scoringVectors
   */
  constructor({ browser, feed, scoringVectors }) {
    /** @param {object} options @returns {Promise<Mindstream_Shared_Api_Feed_Response>} */
    this.getPage = async function (options = {}) {
      const { cursor } = /** @type {{cursor?: unknown}} */ (options);
      const url = new browser.URL('/api/feed', browser.getLocation().origin);
      const normalizedCursor = feed.createCursor(cursor);
      if (normalizedCursor) {
        url.searchParams.set('id', String(normalizedCursor.id));
        if (normalizedCursor.publishedAt) url.searchParams.set('publishedAt', normalizedCursor.publishedAt);
      }
      const response = await browser.fetch(url.toString(), { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`Feed request failed with HTTP ${response.status}.`);
      return feed.createResponse(await response.json());
    };

    /** @param {number} id @returns {Promise<Mindstream_Shared_Api_Feed_Response>} */
    this.getPublication = async function (id) {
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error('Publication id must be a positive integer.');
      }
      const url = new browser.URL('/api/feed', browser.getLocation().origin);
      url.searchParams.set('publication', String(id));
      const response = await browser.fetch(url.toString(), { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`Publication request failed with HTTP ${response.status}.`);
      return feed.createResponse(await response.json());
    };

    /** @param {number[]} publicationIds @returns {Promise<Mindstream_Shared_Api_ScoringVectors_Response>} */
    this.getScoringVectors = async function (publicationIds) {
      const request = scoringVectors.createRequest({ publicationIds });
      const url = new browser.URL('/api/scoring-vectors', browser.getLocation().origin);
      url.searchParams.set('ids', request.publicationIds.join(','));
      const response = await browser.fetch(url.toString(), { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`Scoring-vectors request failed with HTTP ${response.status}.`);
      return scoringVectors.createResponse(await response.json());
    };
  }
}

export const __deps__ = Object.freeze({
  browser: 'Mindstream_Web_Platform_Browser$',
  feed: 'Mindstream_Shared_Api_Feed$',
  scoringVectors: 'Mindstream_Shared_Api_ScoringVectors$',
});
