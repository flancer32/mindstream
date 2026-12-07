import assert from 'node:assert/strict';
import test from 'node:test';

import { createTestContainer } from '../../../di-node.mjs';

const buildLogger = function () {
  return { exception() {} };
};

const createQuery = function (rows) {
  const calls = { join: [], select: [], whereIn: [], whereNotNull: [], orderBy: [], limit: [], raw: [] };
  const builder = {
    join(...args) { calls.join.push(args); return builder; },
    select(...args) { calls.select.push(args); return builder; },
    whereIn(...args) { calls.whereIn.push(args); return builder; },
    whereNotNull(...args) { calls.whereNotNull.push(args); return builder; },
    orderBy(...args) { calls.orderBy.push(args); return builder; },
    limit(...args) { calls.limit.push(args); return builder; },
    then(resolve, reject) {
      const requestedIds = new Set(calls.whereIn[0]?.[1] ?? []);
      const eligible = rows.filter((row) => row.published_at !== null
        && row.annotation !== null
        && row.overview !== null
        && row.annotation_embedding !== null
        && row.overview_embedding !== null);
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

test('Mindstream_Back_Web_Api_ScoringVectors returns requested eligible vectors, preferring overview with annotation fallback', async () => {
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

  const result = await api.getScoringVectors([7, 8, 9]);

  assert.deepEqual(result.items.map(({ publicationId }) => publicationId), [7, 8]);
  assert.equal(result.items[0].revision, 'revision-7');
  assert.equal(result.items[0].vector[0], Math.fround(0.37));
  assert.equal(result.items[1].revision, 'revision-8');
  assert.equal(result.items[1].vector[0], Math.fround(0.21));
  assert.notEqual(result.items[0].vector[0], result.items[1].vector[0]);
  assert.deepEqual(calls.whereIn, [['p.id', [7, 8, 9]]]);
  assert.deepEqual(calls.whereNotNull.map(([column]) => column).sort(), [
    'e.annotation_embedding',
    'e.overview_embedding',
    'p.rss_published_at',
    's.annotation',
    's.overview',
  ].sort());
  assert.deepEqual(calls.orderBy, [['p.rss_published_at', 'desc'], ['p.id', 'desc']]);
});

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
