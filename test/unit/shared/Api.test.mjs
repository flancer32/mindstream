import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../di-node.mjs';

test('Mindstream_Shared_Api_Feed creates one immutable transport response', async () => {
  const container = await createTestContainer();
  const feed = await container.get('Mindstream_Shared_Api_Feed$');

  const response = feed.createResponse({
    sources: [{ code: 'habr', name: 'Habr', url: 'https://habr.com/' }],
    items: [{
      id: 7,
      sourceCode: 'habr',
      title: 'A publication',
      url: 'https://habr.com/post/7',
      publishedAt: '2026-07-27T00:00:00.000Z',
      annotation: 'Short annotation',
      overview: 'Long overview',
      scoringVectorRevision: 'sha256:abc123',
    }],
    cursor: { id: 7, publishedAt: '2026-07-27T00:00:00.000Z' },
  });

  assert.equal(response.items[0].scoringVectorRevision, 'sha256:abc123');
  assert.equal(Object.hasOwn(response.items[0], 'embeddings'), false);
  assert.equal(JSON.stringify(response).includes('embeddings'), false);
  assert.equal(response.cursor.id, 7);
  assert.throws(() => feed.createResponse({ sources: [], items: [{ id: 'invalid' }] }));
  assert.throws(() => feed.createResponse({ sources: [], items: [{
    id: 7,
    sourceCode: 'habr',
    url: 'https://habr.com/post/7',
    annotation: 'Short annotation',
    overview: 'Long overview',
  }] }), /scoringVectorRevision/u);
});

test('Mindstream_Shared_Api_ScoringVectors validates bounded requests and immutable vector responses', async () => {
  const container = await createTestContainer();
  const vectors = await container.get('Mindstream_Shared_Api_ScoringVectors$');
  const vector = Array(1536).fill(0.25);

  assert.equal(vectors.getVectorDimensions(), 1536);
  const request = vectors.createRequest({ publicationIds: [7, '8'] });
  assert.deepEqual(request.publicationIds, [7, 8]);
  assert.equal(Object.isFrozen(request.publicationIds), true);
  assert.throws(() => vectors.createRequest({ publicationIds: Array(51).fill(1) }), /at most 50/u);
  assert.throws(() => vectors.createRequest({ publicationIds: [0] }), /positive safe integer/u);

  const response = vectors.createResponse({
    items: [{ publicationId: 7, revision: 'sha256:abc123', vector }],
  });
  assert.equal(response.items[0].publicationId, 7);
  assert.equal(response.items[0].revision, 'sha256:abc123');
  assert.equal(response.items[0].vector.length, 1536);
  assert.equal(Object.isFrozen(response.items[0].vector), true);
  assert.equal(Object.isFrozen(response.items), true);
  assert.throws(() => vectors.createResponse({ items: [{ publicationId: 7, revision: 'r1', vector: [1] }] }), /1536/u);
  assert.throws(() => vectors.createResponse({ items: [{ publicationId: 7, revision: 'r1', vector: [...vector.slice(0, -1), Infinity] }] }), /finite numbers/u);
  assert.throws(() => vectors.createResponse({ items: Array(51).fill({ publicationId: 7, revision: 'r1', vector }) }), /at most 50/u);
});

test('Mindstream_Shared_Api_Attention uses the same signal form for browser and backend', async () => {
  const container = await createTestContainer();
  const attention = await container.get('Mindstream_Shared_Api_Attention$');

  const signal = attention.createClientSignal({
    identity: '1b7e2f0d-3c80-4c25-8d9a-9862bda6ae40',
    pubId: 42,
    type: 'source_click_after_overview',
  });

  assert.deepEqual(signal, {
    identity: '1b7e2f0d-3c80-4c25-8d9a-9862bda6ae40',
    publication_id: 42,
    attention_type: 'link_click_after_overview',
  });
  assert.throws(() => attention.createSignal({ ...signal, attention_type: 'unknown' }));
});
