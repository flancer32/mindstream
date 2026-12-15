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

  const warmContainer = await createTestContainer();
  warmContainer.register('Mindstream_Web_Platform_Browser$', { indexedDB });
  warmContainer.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  warmContainer.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) { requests.push(ids); throw new Error('A persisted matching vector must not be fetched.'); },
  });
  const warmScore = await warmContainer.get('Mindstream_Web_InterestScore$');
  const warm = await warmScore.resolveVectors([item(1, 'revision-1'), item(3, 'revision-3')]);
  assert.deepEqual(requests, [[1, 3]], 'matching cached revisions cause no vector request');
  assert.deepEqual(warm.items.map((entry) => entry.revision), ['revision-1', 'revision-3']);

  currentRevisions.set(1, 'revision-1b');
  const changed = await interestScore.resolveVectors([item(1, 'revision-1b'), item(3, 'revision-3'), item(2, 'revision-2')]);
  assert.deepEqual(requests, [[1, 3], [1, 2]], 'changed and new publications are fetched together while the current entry remains cached');
  assert.deepEqual(changed.items.map((entry) => [entry.publicationId, entry.revision]), [[1, 'revision-1b'], [3, 'revision-3'], [2, 'revision-2']]);
  assert.equal(indexedDB.records.has(JSON.stringify([1, 'revision-1b'])), true);
  assert.equal(indexedDB.records.has(JSON.stringify([1, 'revision-1'])), true, 'the previous revision may remain stored but is never used for the changed item');
});

test('scoring-vector resolution fails on the first batch with a missing required result and does not cache partial data', async () => {
  const container = await createTestContainer();
  const indexedDB = createIndexedDb();
  const requests = [];
  container.register('Mindstream_Web_Platform_Browser$', { indexedDB });
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      requests.push(ids);
      return { items: [{ publicationId: ids[0], revision: 'r1', vector: vector(0.1) }] };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  await assert.rejects(
    () => interestScore.resolveVectors([item(1, 'r1'), item(2, 'r2')]),
    /missing a valid required vector for publication 2/u,
  );
  assert.deepEqual(requests, [[1, 2]]);
  assert.equal(indexedDB.records.size, 0);
});

test('scoring-vector resolution stops after a failed first batch without requesting later IDs', async () => {
  const container = await createTestContainer();
  const indexedDB = createIndexedDb();
  const requests = [];
  container.register('Mindstream_Web_Platform_Browser$', { indexedDB });
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      requests.push(ids);
      return { items: ids.slice(0, -1).map((publicationId) => ({
        publicationId,
        revision: `r${publicationId}`,
        vector: vector(publicationId / 100),
      })) };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  const items = Array.from({ length: 101 }, (_, index) => item(index + 1, `r${index + 1}`));
  await assert.rejects(() => interestScore.resolveVectors(items), /missing a valid required vector for publication 50/u);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].length, 50);
  assert.equal(indexedDB.records.size, 0);
});

test('scoring-vector resolution rejects zero-norm network data before requesting a later batch', async () => {
  const container = await createTestContainer();
  const requests = [];
  container.register('Mindstream_Web_Platform_Browser$', {});
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      requests.push(ids);
      return { items: ids.map((publicationId) => ({ publicationId, revision: `r${publicationId}`, vector: Array(1536).fill(0) })) };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  const items = Array.from({ length: 51 }, (_, index) => item(index + 1, `r${index + 1}`));
  await assert.rejects(() => interestScore.resolveVectors(items), /non-zero norm/u);
  assert.deepEqual(requests, [items.slice(0, 50).map(({ id }) => id)]);
});

test('scoring vectors reuse matching in-memory revisions when IndexedDB is unavailable', async () => {
  const container = await createTestContainer();
  const requests = [];
  container.register('Mindstream_Web_Platform_Browser$', {});
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      requests.push(ids);
      return { items: ids.map((publicationId) => ({ publicationId, revision: `r${publicationId}`, vector: vector(publicationId / 100) })) };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  const requested = [item(1, 'r1')];
  await interestScore.resolveVectors(requested);
  await interestScore.resolveVectors(requested);
  assert.deepEqual(requests, [[1]]);
});

test('scoring-vector cache misses are fetched in sequential batches of at most fifty', async () => {
  const container = await createTestContainer();
  const requests = [];
  container.register('Mindstream_Web_Platform_Browser$', {});
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      requests.push(ids);
      return { items: ids.map((publicationId) => ({ publicationId, revision: `r${publicationId}`, vector: vector(publicationId / 100) })) };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  const items = Array.from({ length: 101 }, (_, index) => item(index + 1, `r${index + 1}`));
  const resolved = await interestScore.resolveVectors(items);
  assert.deepEqual(requests.map((batch) => batch.length), [50, 50, 1]);
  assert.equal(resolved.items.length, 101);
});

test('attention projection receives unresolved loaded vectors so it can fail after commit', async () => {
  const container = await createTestContainer();
  let captured;
  const targetVector = vector(0.1);
  container.register('Mindstream_Web_Platform_Browser$', {});
  container.register('Mindstream_Web_Attention$', {
    init() {},
    hasInterestProfile: () => true,
    async recordAttention() {},
    projectScores(visiblePublications) {
      captured = visiblePublications;
      if (visiblePublications.some((entry) => !entry.embedding)) throw new Error('Required projection vector is unavailable.');
    },
  });
  container.register('Mindstream_Shared_Api_ScoringVectors$', {
    createItem: (entry) => entry,
    getVectorDimensions: () => 1536,
    getMaxPublicationIds: () => 50,
  });
  container.register('Mindstream_Web_Transport_Feed$', {});
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  interestScore.setScoringVectors([{ publicationId: 1, revision: 'r1', vector: targetVector }]);
  interestScore.init();
  const target = item(1, 'r1');
  const unresolved = item(2, 'r2');
  await interestScore.recordAttention({ type: 'overview_open', pubId: 1 }, target);
  assert.throws(() => interestScore.projectAttention([target, unresolved]), /Required projection vector is unavailable/u);
  assert.equal(captured.length, 2);
  assert.equal(captured[0].embedding, targetVector);
  assert.equal(captured[1].pubId, 2);
  assert.equal(captured[1].embedding, null);
});

test('invalid cached vectors fail without network repair', async () => {
  const container = await createTestContainer();
  const indexedDB = createIndexedDb();
  const invalid = { publicationId: 1, revision: 'r1', vector: [Number.NaN] };
  indexedDB.records.set(JSON.stringify([1, 'r1']), invalid);
  let requests = 0;
  container.register('Mindstream_Web_Platform_Browser$', { indexedDB });
  container.register('Mindstream_Web_Attention$', { init() {}, hasInterestProfile: () => false, getScore: () => null, scorePublication: () => 0, recordAttention: async () => {} });
  container.register('Mindstream_Web_Transport_Feed$', { async getScoringVectors() { requests++; return { items: [] }; } });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  await assert.rejects(() => interestScore.resolveVectors([item(1, 'r1')]), /vector/i);
  assert.equal(requests, 0);
  assert.equal(indexedDB.records.get(JSON.stringify([1, 'r1'])), invalid);
});

test('target-vector failure stops before the attention commit', async () => {
  const container = await createTestContainer();
  let commits = 0;
  container.register('Mindstream_Web_Platform_Browser$', {});
  container.register('Mindstream_Web_Attention$', { init() {}, async recordAttention() { commits++; } });
  container.register('Mindstream_Web_Transport_Feed$', {});
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  interestScore.init();
  await assert.rejects(() => interestScore.recordAttention({ type: 'overview_open', pubId: 1 }, item(1, 'r1')), /Missing scoring vector for publication 1/u);
  assert.equal(commits, 0);
});

test('a fresh zero profile can resolve a target and commit its first deliberate action', async () => {
  const container = await createTestContainer();
  const storage = new Map();
  const signals = [];
  container.register('Mindstream_Web_Platform_Browser$', {
    getStorage: () => ({ getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }),
  });
  container.register('Mindstream_Web_Identity$', { sendAttentionSignal: (payload) => signals.push(payload) });
  container.register('Mindstream_Web_Transport_Feed$', {
    async getScoringVectors(ids) {
      return { items: ids.map((publicationId) => ({ publicationId, revision: 'r1', vector: vector(0.1) })) };
    },
  });
  const interestScore = await container.get('Mindstream_Web_InterestScore$');
  interestScore.init();
  const target = item(1, 'r1');
  assert.equal(interestScore.hasInterestProfile(), false);
  await interestScore.resolveVectors([target]);
  assert.equal(interestScore.hasScoringVector(target), true);
  assert.throws(() => interestScore.scoreItem(target), /inactive/u);
  await interestScore.recordAttention({ type: 'overview_open', pubId: 1 }, target);
  interestScore.projectAttention([target]);
  assert.equal(interestScore.hasInterestProfile(), true);
  assert.deepEqual(signals, [{ type: 'overview_open', pubId: 1 }]);
});
