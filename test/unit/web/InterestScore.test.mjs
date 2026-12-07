import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestContainer } from '../di-node.mjs';

const createIndexedDb = () => {
  const records = new Map();
  let storeCreated = false;
  const database = {
    objectStoreNames: { contains: (name) => name === 'scoringVectors' && storeCreated },
    createObjectStore(name) {
      assert.equal(name, 'scoringVectors');
      storeCreated = true;
    },
    transaction(name) {
      assert.equal(name, 'scoringVectors');
      const transaction = { oncomplete: null, onerror: null, onabort: null };
      let pending = 0;
      const schedule = (request, operation) => {
        pending++;
        queueMicrotask(() => {
          try {
            request.result = operation();
            request.onsuccess?.();
          } catch (error) {
            request.error = error;
            request.onerror?.();
            transaction.onerror?.();
          } finally {
            pending--;
            if (!pending) queueMicrotask(() => transaction.oncomplete?.());
          }
        });
        return request;
      };
      transaction.objectStore = (storeName) => {
        assert.equal(storeName, 'scoringVectors');
        return {
          get: (key) => schedule({}, () => records.get(JSON.stringify(key))),
          put: (entry) => schedule({}, () => {
            records.set(JSON.stringify([entry.publicationId, entry.revision]), entry);
            return [entry.publicationId, entry.revision];
          }),
        };
      };
      return transaction;
    },
  };
  return {
    records,
    open(name, version) {
      assert.equal(name, 'mindstream');
      assert.equal(version, 1);
      const request = { result: database, onupgradeneeded: null, onsuccess: null, onerror: null };
      queueMicrotask(() => {
        request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
};

const item = (id, scoringVectorRevision) => ({ id, scoringVectorRevision });
const vector = (value) => Array(1536).fill(value);

test('scoring vectors reuse matching IndexedDB revisions and batch misses after revision changes', async () => {
  const container = await createTestContainer();
  const indexedDB = createIndexedDb();
  const requests = [];
  const currentRevisions = new Map([[1, 'revision-1'], [2, 'revision-2'], [3, 'revision-3']]);
  container.register('Mindstream_Web_Platform_Browser$', { indexedDB });
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      requests.push(ids);
      return { items: ids.map((publicationId) => ({
        publicationId,
        revision: currentRevisions.get(publicationId),
        vector: vector(publicationId / 10),
      })) };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');

  const cold = await interestScore.resolveVectors([item(1, 'revision-1'), item(3, 'revision-3')]);
  assert.deepEqual(requests, [[1, 3]], 'a cold cache fetches all needed vectors in one batch');
  assert.deepEqual(cold.items.map((entry) => entry.publicationId), [1, 3]);

  const warm = await interestScore.resolveVectors([item(1, 'revision-1'), item(3, 'revision-3')]);
  assert.deepEqual(requests, [[1, 3]], 'matching cached revisions cause no vector request');
  assert.deepEqual(warm.items.map((entry) => entry.revision), ['revision-1', 'revision-3']);

  currentRevisions.set(1, 'revision-1b');
  const changed = await interestScore.resolveVectors([item(1, 'revision-1b'), item(3, 'revision-3'), item(2, 'revision-2')]);
  assert.deepEqual(requests, [[1, 3], [1, 2]], 'changed and new publications are fetched together while the current entry remains cached');
  assert.deepEqual(changed.items.map((entry) => [entry.publicationId, entry.revision]), [[1, 'revision-1b'], [3, 'revision-3'], [2, 'revision-2']]);
  assert.equal(indexedDB.records.has(JSON.stringify([1, 'revision-1b'])), true);
  assert.equal(indexedDB.records.has(JSON.stringify([1, 'revision-1'])), true, 'the previous revision may remain stored but is never used for the changed item');
});
