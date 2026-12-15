import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../../../di-node.mjs';

const buildLogger = function () {
  return { exception() {} };
};

const createQuery = function (rows) {
  const calls = { join: [], leftJoin: [], select: [], whereIn: [], whereNotNull: [], where: [], orderBy: [], limit: [], raw: [] };
  const builder = {
    join(...args) { calls.join.push(args); return builder; },
    leftJoin(...args) { calls.leftJoin.push(args); return builder; },
    select(...args) { calls.select.push(args); return builder; },
    whereIn(...args) { calls.whereIn.push(args); return builder; },
    whereNotNull(...args) { calls.whereNotNull.push(args); return builder; },
    where(...args) { calls.where.push(args); return builder; },
    orderBy(...args) { calls.orderBy.push(args); return builder; },
    limit(...args) { calls.limit.push(args); return builder; },
    then(resolve, reject) {
      const requestedIds = new Set(calls.whereIn[0]?.[1] ?? []);
      const eligible = rows.filter((row) => row.published_at !== null);
      const result = eligible
        .filter((row) => requestedIds.has(Number(row.id)))
        .slice(0, calls.limit[0]?.[0]);
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  const knex = (table) => {
    assert.equal(table, 'mindstream_publication as p');
    return builder;
  };
  knex.raw = (...args) => { calls.raw.push(args); return args[0]; };
  return { knex, calls };
};

const buildRow = ({ id, annotationValue, overviewValue, revision = `revision-${id}` }) => ({
  id,
  status: 'embedding_done',
  published_at: '2026-07-27T00:00:00.000Z',
  annotation: 'Annotation',
  overview: 'Overview',
  annotation_embedding: Array(1536).fill(annotationValue),
  overview_embedding: JSON.stringify(Array(1536).fill(overviewValue)),
  scoring_vector_revision: revision,
});

const getApi = async function (rows) {
  const container = await createTestContainer();
  const { knex, calls } = createQuery(rows);
  const responses = [];
  container.register('Mindstream_Back_Storage_Database$', { get: () => knex });
  container.register('Mindstream_Back_Logger$', buildLogger());
  container.register('TeqFw_Web_Back_Helper_Respond$', {
    code200_Ok(response) { responses.push(response); },
  });
  const api = await container.get('Mindstream_Back_Web_Api_ScoringVectors$');
  return { api, calls, responses };
};

test('Mindstream_Back_Web_Api_ScoringVectors fails the whole read when a claimed-ready vector is invalid', async () => {
  const annotationFallback = buildRow({ id: 8, annotationValue: 0.21, overviewValue: 0.41 });
  annotationFallback.overview_embedding = 'malformed vector';
  const ineligible = buildRow({ id: 9, annotationValue: 0.31, overviewValue: 0.51 });
  ineligible.overview_embedding = null;
  const { api, calls } = await getApi([
    buildRow({ id: 7, annotationValue: 0.11, overviewValue: 0.37 }),
    annotationFallback,
    ineligible,
    buildRow({ id: 10, annotationValue: 0.45, overviewValue: 0.65 }),
  ]);

  await assert.rejects(() => api.getScoringVectors([7, 8, 9]), /Overview embedding must contain exactly 1536 components/u);
});

test('Mindstream_Back_Web_Api_ScoringVectors does not return healthy neighbors when annotation embedding is missing', async () => {
  const missingAnnotation = buildRow({ id: 8, annotationValue: 0.21, overviewValue: 0.41 });
  missingAnnotation.annotation_embedding = null;
  const { api } = await getApi([
    buildRow({ id: 7, annotationValue: 0.11, overviewValue: 0.37 }),
    missingAnnotation,
  ]);
  await assert.rejects(() => api.getScoringVectors([7, 8]), /Annotation embedding must contain exactly 1536 components/u);
});

test('Mindstream_Back_Web_Api_ScoringVectors fails when annotation embedding is malformed despite valid overview', async () => {
  const malformedAnnotation = buildRow({ id: 8, annotationValue: 0.21, overviewValue: 0.41 });
  malformedAnnotation.annotation_embedding = 'malformed vector';
  const { api } = await getApi([
    buildRow({ id: 7, annotationValue: 0.11, overviewValue: 0.37 }),
    malformedAnnotation,
  ]);
  await assert.rejects(() => api.getScoringVectors([7, 8]), /Annotation embedding must contain exactly 1536 components/u);
});

test('Mindstream_Back_Web_Api_ScoringVectors validates both embeddings and returns only overview', async () => {
  const { api, calls } = await getApi([
    buildRow({ id: 7, annotationValue: 0.11, overviewValue: 0.37 }),
  ]);
  const result = await api.getScoringVectors([7]);

  assert.deepEqual(result.items.map(({ publicationId }) => publicationId), [7]);
  assert.equal(result.items[0].revision, 'revision-7');
  assert.equal(result.items[0].vector[0], Math.fround(0.37));
  assert.deepEqual(calls.whereIn, [['p.id', [7]]]);
  assert.ok(calls.where.some(([column, operator, value]) => column === 'p.rss_published_at' && operator === '>' && value === "to_char((CURRENT_TIMESTAMP - INTERVAL '100 days') AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"')"));
  assert.deepEqual(calls.whereNotNull.map(([column]) => column).sort(), [
    'p.rss_published_at',
  ].sort());
  assert.deepEqual(calls.leftJoin, [
    ['mindstream_summary as s', 'p.id', 's.publication_id'],
    ['mindstream_embedding as e', 'p.id', 'e.publication_id'],
  ]);
  assert.deepEqual(calls.orderBy, [['p.rss_published_at', 'desc'], ['p.id', 'desc']]);
});

for (const [field, label] of [['annotation_embedding', 'Annotation'], ['overview_embedding', 'Overview']]) {
  test(`Mindstream_Back_Web_Api_ScoringVectors rejects zero-norm ${label.toLowerCase()} embeddings`, async () => {
    const invalid = buildRow({ id: 8, annotationValue: 0.21, overviewValue: 0.41 });
    invalid[field] = Array(1536).fill(0);
    const { api } = await getApi([invalid]);
    await assert.rejects(() => api.getScoringVectors([8]), new RegExp(`${label} embedding must have a non-zero norm`, 'u'));
  });
}

test('Mindstream_Back_Web_Api_ScoringVectors omits normally incomplete records', async () => {
  const incomplete = buildRow({ id: 9, annotationValue: 0.31, overviewValue: 0.51 });
  incomplete.status = 'embedding_pending';
  incomplete.annotation_embedding = null;
  const { api } = await getApi([incomplete]);
  const result = await api.getScoringVectors([9]);
  assert.deepEqual(result.items, []);
});

test('Mindstream_Back_Web_Api_ScoringVectors fails when a ready summary artifact is missing', async () => {
  const corrupt = buildRow({ id: 8, annotationValue: 0.21, overviewValue: 0.41 });
  corrupt.overview = null;
  const { api } = await getApi([corrupt]);
  await assert.rejects(() => api.getScoringVectors([8]), /missing summary artifacts/u);
});

for (const [name, field, value, label] of [
  ['missing annotation', 'annotation_embedding', null, 'Annotation'],
  ['malformed annotation', 'annotation_embedding', 'bad', 'Annotation'],
  ['missing overview', 'overview_embedding', null, 'Overview'],
  ['malformed overview', 'overview_embedding', 'bad', 'Overview'],
]) {
  test(`Mindstream_Back_Web_Api_ScoringVectors fails a mixed bulk read for ${name}`, async () => {
    const corrupt = buildRow({ id: 8, annotationValue: 0.21, overviewValue: 0.41 });
    corrupt[field] = value;
    const { api } = await getApi([
      buildRow({ id: 7, annotationValue: 0.11, overviewValue: 0.37 }),
      corrupt,
    ]);
    await assert.rejects(() => api.getScoringVectors([7, 8, 999]), new RegExp(`${label} embedding must contain exactly 1536 components`, 'u'));
  });
}

test('Mindstream_Back_Web_Api_ScoringVectors accepts a bounded ID list from its route', async () => {
  const { api, responses, calls } = await getApi([
    buildRow({ id: 7, annotationValue: 0.12, overviewValue: 0.34 }),
  ]);

  await api.handle({ req: { url: '/api/scoring-vectors?ids=7,99' }, res: {} });

  assert.deepEqual(calls.whereIn, [['p.id', [7, 99]]]);
  assert.equal(responses[0].body.items.length, 1);
  assert.equal(responses[0].body.items[0].publicationId, 7);
  await assert.rejects(() => api.handle({ req: { url: `/api/scoring-vectors?ids=${Array(51).fill(1).join(',')}` }, res: {} }), /at most 50/u);
  await assert.rejects(() => api.handle({ req: { url: '/api/scoring-vectors?ids=0' }, res: {} }), /positive/u);
});
