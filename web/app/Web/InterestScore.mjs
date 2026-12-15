// @ts-check
/** @namespace Mindstream_Web_InterestScore  @description DI-managed Mindstream module. */
export default class Mindstream_Web_InterestScore {
  /**
 * @param {object} deps
 * @param {Mindstream_Web_Attention$} deps.attention
 * @param {Mindstream_Web_Platform_Browser$} deps.browser
 * @param {Mindstream_Web_Transport_Feed$} deps.feedTransport
 * @param {Mindstream_Shared_Api_ScoringVectors$} deps.scoringVectors
 */
constructor({ attention, browser, feedTransport, scoringVectors }) {
    let initialized = false;
    let dimension = null;
    const embeddings = new Map();
    const vectorRevisions = new Map();
    const scoreRevisions = new Map();
    let databasePromise = null;
    const DATABASE_NAME = 'mindstream';
    const DATABASE_VERSION = 1;
    const STORE_NAME = 'scoringVectors';

    const openDatabase = () => {
      if (!browser.indexedDB) return Promise.resolve(null);
      if (!databasePromise) databasePromise = new Promise((resolve, reject) => {
        const request = browser.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains(STORE_NAME)) {
            database.createObjectStore(STORE_NAME, { keyPath: ['publicationId', 'revision'] });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Could not open scoring-vector cache.'));
      });
      return databasePromise;
    };

    const readCache = async (items) => {
      if (!items.length) return [];
      const database = await openDatabase();
      if (!database) return [];
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const found = [];
        for (const item of items) {
          const request = store.get([item.id, item.scoringVectorRevision]);
          request.onsuccess = () => { if (request.result) found.push(request.result); };
        }
        transaction.oncomplete = () => resolve(found);
        transaction.onerror = () => reject(transaction.error || new Error('Could not read scoring-vector cache.'));
        transaction.onabort = () => reject(transaction.error || new Error('Scoring-vector cache read was aborted.'));
      });
    };

    const writeCache = async (items) => {
      const database = await openDatabase();
      if (!database || !items.length) return;
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        for (const item of items) store.put(item);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error('Could not update scoring-vector cache.'));
        transaction.onabort = () => reject(transaction.error || new Error('Scoring-vector cache write was aborted.'));
      });
    };
    /**
 * @param {number} publicationId
 * @returns {readonly number[]}
 */
    const ensure = (publicationId, revision) => { const value = embeddings.get(publicationId); if (!value || (revision && vectorRevisions.get(publicationId) !== revision)) throw new Error(`Missing scoring vector for publication ${publicationId ?? 'unknown'}.`); return value; };
    /** @param {readonly Mindstream_Shared_Api_ScoringVectors_Item[]} items */
    this.setScoringVectors = function (items = []) { for (const item of items) { const valid = scoringVectors.createItem(item); embeddings.set(valid.publicationId, valid.vector); vectorRevisions.set(valid.publicationId, valid.revision); } };
    /** @param {readonly Mindstream_Shared_Api_Feed_Item[]} items @returns {Promise<{items: Mindstream_Shared_Api_ScoringVectors_Item[]}>} */
    this.resolveVectors = async function (items = []) {
      this.init();
      const unique = Array.from(new Map(items.map((item) => [item.id, item])).values());
      const current = new Map();
      for (const item of unique) {
        const vector = embeddings.get(item.id);
        if (vector && vectorRevisions.get(item.id) === item.scoringVectorRevision) {
          current.set(item.id, scoringVectors.createItem({ publicationId: item.id, revision: item.scoringVectorRevision, vector }));
        }
      }
      const cacheMisses = unique.filter((item) => !current.has(item.id));
      const cached = cacheMisses.length ? await readCache(cacheMisses) : [];
      for (const entry of cached) {
        const valid = scoringVectors.createItem(entry);
        embeddings.set(valid.publicationId, valid.vector);
        vectorRevisions.set(valid.publicationId, valid.revision);
        current.set(valid.publicationId, valid);
      }
      const missing = unique.filter((item) => current.get(item.id)?.revision !== item.scoringVectorRevision);
      for (const item of missing) {
        embeddings.delete(item.id);
        vectorRevisions.delete(item.id);
      }
      const maxBatchSize = scoringVectors.getMaxPublicationIds();
      for (let offset = 0; offset < missing.length; offset += maxBatchSize) {
        const batch = missing.slice(offset, offset + maxBatchSize);
        const response = await feedTransport.getScoringVectors(batch.map((item) => item.id));
        const requested = new Map(batch.map((item) => [item.id, item.scoringVectorRevision]));
        const freshById = new Map(response.items.map((entry) => [entry.publicationId, entry]));
        const fresh = batch.map((item) => {
          const entry = freshById.get(item.id);
          if (!entry || entry.revision !== requested.get(item.id)) {
            throw new Error(`Scoring-vector response is missing a valid required vector for publication ${item.id}.`);
          }
          return scoringVectors.createItem(entry);
        });
        await writeCache(fresh);
        for (const entry of fresh) {
          current.set(entry.publicationId, entry);
          embeddings.set(entry.publicationId, entry.vector);
          vectorRevisions.set(entry.publicationId, entry.revision);
        }
      }
      const revisions = new Map(unique.map((item) => [item.id, item.scoringVectorRevision]));
      const resolved = unique.map((item) => current.get(item.id)).filter((entry) => entry && revisions.get(entry.publicationId) === entry.revision);
      return { items: resolved };
    };
    /** @param {readonly Mindstream_Shared_Api_ScoringVectors_Item[]} items */
    this.init = function ({ dim } = {}) {
      if (initialized) {
        if (dim !== undefined && dim !== dimension) throw new Error(`Interest scoring is already initialized for dimension ${dimension}.`);
        return;
      }
      dimension = dim ?? scoringVectors.getVectorDimensions();
      attention.init({ dim: dimension });
      initialized = true;
    };
    this.initAttention = function (items) {
      this.setScoringVectors(items);
      this.init({ dim: items?.[0]?.vector?.length ?? scoringVectors.getVectorDimensions() });
    };
    /**
 * @param {Mindstream_Shared_Api_Feed_Item} item
 * @returns {unknown}
 */
this.scoreItem = (item) => { const vector = embeddings.get(item.id); return vector && vectorRevisions.get(item.id) === item.scoringVectorRevision ? attention.scorePublication(vector) : null; };
this.hasScoringVector = (item) => { const vector = embeddings.get(item.id); return Boolean(vector && vectorRevisions.get(item.id) === item.scoringVectorRevision); };
    /**
 * @param {number} pubId
 * @returns {unknown}
 */
this.getScore = (pubId, revision) => scoreRevisions.get(pubId) === revision ? attention.getScore(pubId) : null;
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
this.recordAttention = async (payload, item, options = {}) => {
      await attention.recordAttention(payload, ensure(item.id, item.scoringVectorRevision));
      scoreRevisions.clear();
    };
this.projectAttention = (items = []) => {
      if (!attention.hasInterestProfile()) { scoreRevisions.clear(); return; }
      const visible = items.map((entry) => ({ pubId: entry.id, revision: entry.scoringVectorRevision, embedding: vectorRevisions.get(entry.id) === entry.scoringVectorRevision ? embeddings.get(entry.id) : null }));
      attention.projectScores(visible.map(({ pubId, embedding }) => ({ pubId, embedding })));
      for (const entry of visible) scoreRevisions.set(entry.pubId, entry.revision);
    };
  }
}

export const __deps__ = Object.freeze({
  default: {
    attention: 'Mindstream_Web_Attention$',
    browser: 'Mindstream_Web_Platform_Browser$',
    feedTransport: 'Mindstream_Web_Transport_Feed$',
    scoringVectors: 'Mindstream_Shared_Api_ScoringVectors$',
  },
});
