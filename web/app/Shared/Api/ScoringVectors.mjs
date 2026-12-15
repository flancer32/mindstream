// @ts-check
/**
 * @namespace Mindstream_Shared_Api_ScoringVectors
 * @description Creates and validates bounded scoring-vector transport DTOs.
 */
export default class Mindstream_Shared_Api_ScoringVectors {
  /** @description Initializes scoring-vector DTO validators. */
  constructor() {
    const MAX_PUBLICATION_IDS = 50;
    const VECTOR_DIMENSIONS = 1536;

    this.getVectorDimensions = () => VECTOR_DIMENSIONS;
    this.getMaxPublicationIds = () => MAX_PUBLICATION_IDS;

    /** @param {unknown} value @param {string} name @returns {Record<string, unknown>} */
    const requireObject = (value, name) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new TypeError(`${name} must be an object.`);
      }
      return /** @type {Record<string, unknown>} */ (value);
    };
    /** @param {unknown} value @param {string} name @returns {number} */
    const requirePublicationId = (value, name) => {
      const id = Number(value);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new TypeError(`${name} must be a positive safe integer.`);
      }
      return id;
    };
    /** @param {unknown} value @param {string} name @returns {string} */
    const requireText = (value, name) => {
      if (typeof value !== 'string' || !value.trim()) {
        throw new TypeError(`${name} must be a non-empty string.`);
      }
      return value.trim();
    };
    /** @param {unknown} value @param {string} name @returns {readonly number[]} */
    const requireVector = (value, name) => {
      if (!Array.isArray(value) || value.length !== VECTOR_DIMENSIONS) {
        throw new TypeError(`${name} must contain exactly ${VECTOR_DIMENSIONS} components.`);
      }
      const vector = value.map((entry) => {
        const number = Number(entry);
        if (!Number.isFinite(number)) throw new TypeError(`${name} must contain only finite numbers.`);
        return number;
      });
      if (!Math.hypot(...vector)) throw new TypeError(`${name} must have a non-zero norm.`);
      return Object.freeze(vector);
    };

    /** @param {unknown} value @returns {Mindstream_Shared_Api_ScoringVectors_Request} */
    this.createRequest = function (value) {
      const source = /** @type {Mindstream_Shared_Api_ScoringVectors_Request} */ (requireObject(value, 'Scoring-vectors request'));
      if (!Array.isArray(source.publicationIds) || source.publicationIds.length > MAX_PUBLICATION_IDS) {
        throw new TypeError(`Scoring-vectors request publicationIds must be an array of at most ${MAX_PUBLICATION_IDS} IDs.`);
      }
      return Object.freeze({
        publicationIds: Object.freeze(source.publicationIds.map((id) => requirePublicationId(id, 'Scoring-vectors publication ID'))),
      });
    };

    /** @param {unknown} value @returns {Mindstream_Shared_Api_ScoringVectors_Item} */
    this.createItem = function (value) {
      const source = /** @type {Mindstream_Shared_Api_ScoringVectors_Item} */ (requireObject(value, 'Scoring-vector item'));
      return Object.freeze({
        publicationId: requirePublicationId(source.publicationId, 'Scoring-vector publication ID'),
        revision: requireText(source.revision, 'Scoring-vector revision'),
        vector: requireVector(source.vector, 'Scoring vector'),
      });
    };

    /** @param {unknown} value @returns {Mindstream_Shared_Api_ScoringVectors_Response} */
    this.createResponse = function (value) {
      const source = /** @type {Mindstream_Shared_Api_ScoringVectors_Response} */ (requireObject(value, 'Scoring-vectors response'));
      if (!Array.isArray(source.items) || source.items.length > MAX_PUBLICATION_IDS) {
        throw new TypeError(`Scoring-vectors response items must be an array of at most ${MAX_PUBLICATION_IDS} items.`);
      }
      return Object.freeze({ items: Object.freeze(source.items.map((entry) => this.createItem(entry))) });
    };
  }
}
