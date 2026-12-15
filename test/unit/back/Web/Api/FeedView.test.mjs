import assert from 'node:assert/strict';
import test from 'node:test';
import { Buffer } from 'node:buffer';

import { createTestContainer } from '../../../di-node.mjs';

const buildLogger = function () {
  return {
    info() {},
    debug() {},
    warn() {},
    error() {},
    exception() {},
  };
};

const createWhereCollector = function () {
  const calls = [];
  const builder = {
    where(...args) {
      if (typeof args[0] === 'function') {
        const nested = createWhereCollector();
        args[0].call(nested.builder);
        calls.push({ type: 'whereNested', calls: nested.calls });
      } else {
        calls.push({ type: 'where', args });
      }
      return builder;
    },
    andWhere(...args) {
      calls.push({ type: 'andWhere', args });
      return builder;
    },
    orWhere(...args) {
      if (typeof args[0] === 'function') {
        const nested = createWhereCollector();
        args[0].call(nested.builder);
        calls.push({ type: 'orWhereNested', calls: nested.calls });
      } else {
        calls.push({ type: 'orWhere', args });
      }
      return builder;
    },
  };

  return { builder, calls };
};

const createQueryBuilder = function ({ rows } = {}) {
  const calls = {
    join: [],
    leftJoin: [],
    select: [],
    whereNotNull: [],
    where: [],
    whereNested: [],
    raw: [],
    orderBy: [],
    limit: [],
  };

  const builder = {
    join(...args) {
      calls.join.push(args);
      return builder;
    },
    leftJoin(...args) {
      calls.leftJoin.push(args);
      return builder;
    },
    select(...args) {
      calls.select.push(args);
      return builder;
    },
    raw(...args) {
      calls.raw.push(args);
      return args[0];
    },
    whereNotNull(...args) {
      calls.whereNotNull.push(args);
      return builder;
    },
    where(...args) {
      if (typeof args[0] === 'function') {
        const nested = createWhereCollector();
        args[0].call(nested.builder);
        calls.whereNested.push(nested.calls);
      } else {
        calls.where.push(args);
      }
      return builder;
    },
    orderBy(...args) {
      calls.orderBy.push(args);
      return builder;
    },
    limit(...args) {
      calls.limit.push(args);
      return builder;
    },
    then(resolve, reject) {
      return Promise.resolve(rows ?? []).then(resolve, reject);
    },
  };

  return { builder, calls };
};

const createKnexStub = function ({ rows } = {}) {
  const { builder, calls } = createQueryBuilder({ rows });
  const knex = function (table) {
    if (table === 'mindstream_publication as p') return builder;
    throw new Error(`Unexpected table "${table}".`);
  };
  knex.raw = (...args) => {
    calls.raw.push(args);
    return args[0];
  };
  return { knex, calls };
};

const buildRow = function ({
  id = 1,
  sourceCode = 'habr',
  sourceName = 'Habr',
  sourceUrl = 'https://habr.com',
  title = 'Title',
  publicationUrl = 'https://habr.com/1',
  publishedAt = '2025-01-01T00:00:00.000Z',
  annotation = 'Annotation',
  overview = 'Overview',
  annotationEmbedding = Array(1536).fill(id / 100),
  overviewEmbedding = JSON.stringify(Array(1536).fill(id / 200))
} = {}) {
  return {
    id,
    source_code: sourceCode,
    source_name: sourceName,
    source_url: sourceUrl,
    status: 'embedding_done',
    title,
    publication_url: publicationUrl,
    published_at: publishedAt,
    annotation,
    overview,
    annotation_embedding: annotationEmbedding,
    overview_embedding: overviewEmbedding,
    scoring_vector_revision: `revision-${id}`,
  };
};

const getApi = async function ({ rows } = {}) {
  const container = await createTestContainer();
  const { knex, calls } = createKnexStub({ rows });
  const responses = [];

  container.register('Mindstream_Back_Storage_Database$', { get: () => knex });
  container.register('Mindstream_Back_Logger$', buildLogger());
  container.register('TeqFw_Web_Back_Helper_Respond$', { code200_Ok(response) { responses.push(response); } });

  const api = await container.get('Mindstream_Back_Web_Api_FeedView$');
  return { api, calls, responses };
};

test('Mindstream_Back_Web_Api_FeedView returns FeedView DTO structure', async () => {
  const rows = [
    buildRow({ id: 10, overviewEmbedding: JSON.stringify(Array(1536).fill(0.5)) }),
    buildRow({ id: 9, title: null, publicationUrl: 'https://habr.com/2' }),
  ];
  const { api } = await getApi({ rows });

  const result = await api.getFeedView();

  assert.ok(Array.isArray(result.sources));
  assert.ok(Array.isArray(result.items));
  assert.equal(result.items.length, 2);
  assert.equal(result.sources.length, 1);
  assert.ok(result.cursor);
  assert.equal(result.cursor.id, 9);
  assert.equal(result.cursor.publishedAt, '2025-01-01T00:00:00.000000Z');

  const item = result.items[0];
  assert.deepEqual(
    Object.keys(item).sort(),
    ['annotation', 'id', 'overview', 'publishedAt', 'scoringVectorRevision', 'sourceCode', 'title', 'url'].sort()
  );
  assert.equal(item.scoringVectorRevision, 'revision-10');
  assert.equal(Object.hasOwn(item, 'embeddings'), false);
  assert.equal(JSON.stringify(result).includes('embedding'), false);
});

test('Mindstream_Back_Web_Api_FeedView validates vectors internally and omits them from the response', async () => {
  const { api, calls } = await getApi({
    rows: [buildRow({
      annotationEmbedding: Array(1536).fill(0.1),
      overviewEmbedding: JSON.stringify(Array(1536).fill(0.1)),
    })],
  });

  const result = await api.getFeedView();

  assert.equal(result.items[0].scoringVectorRevision, 'revision-1');
  assert.deepEqual(result.items[0] && Object.keys(result.items[0]).filter((key) => /embedding/u.test(key)), []);
  assert.ok(calls.select.flat().includes('e.annotation_embedding as annotation_embedding'));
  assert.ok(calls.select.flat().includes('e.overview_embedding as overview_embedding'));
});

for (const [name, field, value, label] of [
  ['missing annotation', 'annotation_embedding', null, 'annotation'],
  ['malformed annotation', 'annotation_embedding', 'bad', 'annotation'],
  ['missing overview', 'overview_embedding', null, 'overview'],
  ['malformed overview', 'overview_embedding', 'bad', 'overview'],
]) {
  test(`Mindstream_Back_Web_Api_FeedView fails a page with a healthy neighbor when a ready ${name} is present`, async () => {
    const corrupt = buildRow({ id: 2 });
    corrupt[field] = value;
    const { api } = await getApi({ rows: [buildRow({ id: 1 }), corrupt] });
    await assert.rejects(() => api.getFeedView(), new RegExp(`Claimed-ready publication 2 has an invalid ${label} embedding`, 'u'));
  });
}

test('Mindstream_Back_Web_Api_FeedView fails a focused read when a ready overview embedding is malformed', async () => {
  const corrupt = buildRow({ id: 2 });
  corrupt.overview_embedding = 'bad';
  const { api } = await getApi({ rows: [corrupt] });
  await assert.rejects(() => api.getFeedView({ publicationId: 2 }), /Claimed-ready publication 2 has an invalid overview embedding/u);
});

for (const [name, field, value, label] of [
  ['missing annotation', 'annotation_embedding', null, 'annotation'],
  ['malformed annotation', 'annotation_embedding', 'bad', 'annotation'],
  ['missing overview', 'overview_embedding', null, 'overview'],
  ['malformed overview', 'overview_embedding', 'bad', 'overview'],
]) {
  test(`Mindstream_Back_Web_Api_FeedView fails a focused read for ${name}`, async () => {
    const corrupt = buildRow({ id: 2 });
    corrupt[field] = value;
    const { api } = await getApi({ rows: [corrupt] });
    await assert.rejects(() => api.getFeedView({ publicationId: 2 }), new RegExp(`Claimed-ready publication 2 has an invalid ${label} embedding`, 'u'));
  });
}

test('Mindstream_Back_Web_Api_FeedView enforces feed filters in query', async () => {
  const { api, calls } = await getApi({ rows: [buildRow()] });

  await api.getFeedView();

  const joins = calls.join.map((args) => args[0]);
  assert.ok(joins.includes('mindstream_summary as s'));
  assert.deepEqual(calls.leftJoin, [['mindstream_embedding as e', 'p.id', 'e.publication_id']]);
  assert.ok(joins.includes('mindstream_source as src'));

  const notNullColumns = calls.whereNotNull.map((args) => args[0]).sort();
  assert.deepEqual(notNullColumns, [
    'p.rss_published_at',
    's.annotation',
    's.overview',
  ].sort());
  assert.ok(calls.where.some((args) => args[0] === 'p.status' && args[1] === 'embedding_done'));
  assert.ok(calls.where.some((args) => args[0] === 'p.rss_published_at' && args[1] === '>' && args[2] === "to_char((CURRENT_TIMESTAMP - INTERVAL '100 days') AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"')"));
});

test('Mindstream_Back_Web_Api_FeedView preserves metadata and reduces representative serialized JSON bytes', async () => {
  const rows = Array.from({ length: 50 }, (_, index) => buildRow({ id: 50 - index }));
  const { api } = await getApi({ rows });
  const response = await api.getFeedView();
  const legacyResponse = {
    ...response,
    items: response.items.map((item) => {
      const row = rows.find((entry) => entry.id === item.id);
      return {
        id: item.id,
        sourceCode: item.sourceCode,
        title: item.title,
        url: item.url,
        publishedAt: item.publishedAt,
        annotation: item.annotation,
        overview: item.overview,
        embeddings: {
          annotation: Array(1536).fill(Math.fround(Number(row.annotation_embedding[0]))),
          overview: Array(1536).fill(Math.fround(Number(JSON.parse(row.overview_embedding)[0]))),
        },
      };
    }),
  };
  const legacyBytes = Buffer.byteLength(JSON.stringify(legacyResponse), 'utf8');
  const feedBytes = Buffer.byteLength(JSON.stringify(response), 'utf8');

  assert.equal(response.items.length, 50);
  assert.equal(response.cursor.id, 1);
  assert.equal(response.items[0].scoringVectorRevision, 'revision-50');
  assert.ok(legacyBytes > feedBytes * 10, `Expected vector-free JSON (${feedBytes} bytes) to be at least 10x smaller than legacy JSON (${legacyBytes} bytes).`);
});

test('Mindstream_Back_Web_Api_FeedView applies sorting and cursor filter', async () => {
  const rows = [buildRow({ id: 5 })];
  const { api, calls } = await getApi({ rows });

  await api.getFeedView({
    cursor: {
      publishedAt: '2025-01-02T00:00:00.000Z',
      id: 100,
    },
  });

  assert.deepEqual(calls.orderBy, [
    ['p.rss_published_at', 'desc'],
    ['p.id', 'desc'],
  ]);

  assert.equal(calls.whereNested.length, 1);
  const cursorGroup = calls.whereNested[0];
  assert.deepEqual(cursorGroup[0], {
    type: 'where',
    args: ['p.rss_published_at', '<', '2025-01-02T00:00:00.000000Z'],
  });
  assert.deepEqual(cursorGroup[1].type, 'orWhereNested');
  assert.deepEqual(cursorGroup[1].calls[0], {
    type: 'where',
    args: ['p.rss_published_at', '=', '2025-01-02T00:00:00.000000Z'],
  });
  assert.deepEqual(cursorGroup[1].calls[1], {
    type: 'andWhere',
    args: ['p.id', '<', 100],
  });
});

test('Mindstream_Back_Web_Api_FeedView preserves database microseconds in its next-page cursor', async () => {
  const { api } = await getApi({ rows: [buildRow({ id: 7, publishedAt: '2025-01-01T00:00:00.123456Z' })] });

  const result = await api.getFeedView();

  assert.equal(result.cursor.publishedAt, '2025-01-01T00:00:00.123456Z');
});

test('Mindstream_Back_Web_Api_FeedView omits cursor on empty results', async () => {
  const { api } = await getApi({ rows: [] });

  const result = await api.getFeedView();

  assert.deepEqual(result, { sources: [], items: [] });
});

test('Mindstream_Back_Web_Api_FeedView returns one processed publication without a cursor', async () => {
  const { api, calls } = await getApi({ rows: [buildRow({ id: 42 })] });

  const result = await api.getFeedView({ publicationId: 42 });

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id, 42);
  assert.equal(result.cursor, undefined);
  assert.deepEqual(calls.where.at(-1), ['p.id', 42]);
});

test('Mindstream_Back_Web_Api_FeedView reads a permalink query and rejects an invalid id', async () => {
  const { api, responses } = await getApi({ rows: [buildRow({ id: 42 })] });

  await api.handle({ req: { url: '/api/feed?publication=42' }, res: {} });

  assert.equal(responses[0].body.items[0].id, 42);
  await assert.rejects(() => api.handle({ req: { url: '/api/feed?publication=nope' }, res: {} }), /positive integer/u);
});

test('Mindstream_Back_Web_Api_FeedView never returns more than 50 items', async () => {
  const rows = Array.from({ length: 60 }, (_, index) => buildRow({ id: 60 - index }));
  const { api } = await getApi({ rows });

  const result = await api.getFeedView();

  assert.equal(result.items.length, 50);
});
