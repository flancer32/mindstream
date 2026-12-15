import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import { createTestContainer } from '../unit/di-node.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const testDatabase = process.env.DEM_TEST_PG_DATABASE ?? 'dem_rdb_test';
const testHost = process.env.DEM_TEST_PG_HOST ?? '/var/run/postgresql';
const testUser = process.env.DEM_TEST_PG_USER ?? process.env.USER;

const createContainer = async function ({ schema, includePublic = true }) {
  const container = await createTestContainer();
  container.addNamespaceRoot('TeqFw_Dem_', path.join(projectRoot, 'node_modules/@teqfw/dem/src'), '.mjs');
  container.addNamespaceRoot('TeqFw_Dem_RDb_', path.join(projectRoot, 'node_modules/@teqfw/dem-rdb/src'), '.mjs');
  container.addNamespaceRoot('TeqFw_Cli_', path.join(projectRoot, 'node_modules/@teqfw/cli/src'), '.mjs');

  const source = await container.get('TeqFw_Cfg_Source_Object$');
  const loader = await container.get('TeqFw_Cfg_Loader$');
  const settings = {
    TEQFW_DEM_RDB__CLIENT: 'pg',
    TEQFW_DEM_RDB__HOST: testHost,
    TEQFW_DEM_RDB__DATABASE: testDatabase,
    TEQFW_DEM_RDB__USER: testUser,
    TEQFW_DEM_RDB__SEARCH_PATH: includePublic ? [schema, 'public'] : [schema],
  };
  if (process.env.DEM_TEST_PG_PORT) settings.TEQFW_DEM_RDB__PORT = Number(process.env.DEM_TEST_PG_PORT);
  if (process.env.DEM_TEST_PG_PASSWORD) settings.TEQFW_DEM_RDB__PASSWORD = process.env.DEM_TEST_PG_PASSWORD;
  await loader.load([source.create(settings, 'dem-postgresql-test')]);
  return { container, storage: await container.get('Mindstream_Back_Storage_DemDatabase$') };
};

const createAdminClient = async function () {
  const container = await createTestContainer();
  const pg = await container.get('node:pg');
  return new pg.Client({
    database: testDatabase,
    host: testHost,
    user: testUser,
    ...(process.env.DEM_TEST_PG_PORT ? { port: Number(process.env.DEM_TEST_PG_PORT) } : {}),
    ...(process.env.DEM_TEST_PG_PASSWORD ? { password: process.env.DEM_TEST_PG_PASSWORD } : {}),
  });
};

const withSchema = async function (callback) {
  const schema = `mindstream_dem_test_${process.pid}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const admin = await createAdminClient();
  await admin.connect();
  await admin.query(`CREATE SCHEMA "${schema}"`);
  try {
    await callback({ schema, admin });
  } finally {
    await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
    await admin.end();
  }
};

const openStorage = async function (schema, includePublic = true) {
  const { container, storage } = await createContainer({ schema, includePublic });
  const result = await storage.initialize({ hostRoot: projectRoot, scope: 'mindstream' });
  return { container, storage, ...result };
};

const timestamp = '2026-11-23T12:34:56.123456Z';

test('DEM-RDB initializes and reopens with public as its only schema', async () => {
  const admin = await createAdminClient();
  await admin.connect();
  const current = [
    'dem_application', 'dem_snapshot', 'mindstream_attention', 'mindstream_embedding', 'mindstream_extraction',
    'mindstream_identity', 'mindstream_publication', 'mindstream_source', 'mindstream_summary',
  ];
  const listTables = () => admin.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename");
  try {
    assert.deepEqual((await listTables()).rows, []);
    try {
      const first = await openStorage('public', false);
      try {
        assert.equal(first.history.created, true);
        assert.deepEqual((await listTables()).rows.map(({ tablename }) => tablename), current);
      } finally {
        await first.storage.close();
      }
      const reopened = await openStorage('public', false);
      try {
        assert.equal(reopened.history.created, false);
      } finally {
        await reopened.storage.close();
      }
    } finally {
      await admin.query(`DROP TABLE IF EXISTS ${current.map((name) => `public.${name}`).join(', ')}`);
    }
  } finally {
    await admin.end();
  }
});

test('DEM-RDB initializes and reopens native vector schema with required constraints', async () => {
  await withSchema(async ({ schema, admin }) => {
    const first = await openStorage(schema);
    assert.equal(first.history.created, true);

    const client = first.storage.getClient();
    const columns = (await admin.query(
      `SELECT a.attname AS column_name, format_type(a.atttypid, a.atttypmod) AS physical_type
       FROM pg_attribute a
       JOIN pg_class c ON c.oid = a.attrelid
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = $1 AND c.relname = 'mindstream_embedding' AND a.attnum > 0
       ORDER BY a.attname`,
      [schema],
    )).rows;
    assert.deepEqual(columns.filter(({ column_name }) => column_name.endsWith('_embedding')),
      [
        { column_name: 'annotation_embedding', physical_type: 'vector(1536)' },
        { column_name: 'overview_embedding', physical_type: 'vector(1536)' },
      ]);
    assert.equal(await client('dem_snapshot').count('* as count').then((rows) => Number(rows[0].count)), 1);
    assert.equal(await client('dem_application').count('* as count').then((rows) => Number(rows[0].count)), 1);

    const sourceRepository = await first.backend.get({ path: '/mindstream/source' });
    const source = (await sourceRepository.create({ record: {
      id: '1',
      code: 'test-source', url: 'https://example.test/feed', name: 'Test', description: null, is_active: true,
      created_at: timestamp, updated_at: timestamp,
    } })).record;
    const explicitSource = (await sourceRepository.create({ record: {
      id: '9000000000000', code: 'explicit-source', url: 'https://example.test/explicit', name: 'Explicit',
      description: null, is_active: true, created_at: timestamp, updated_at: timestamp,
    } })).record;
    assert.equal(explicitSource.id, '9000000000000');
    const followingSource = (await sourceRepository.create({ record: {
      id: '9000000000001',
      code: 'following-source', url: 'https://example.test/following', name: 'Following', description: null,
      is_active: true, created_at: timestamp, updated_at: timestamp,
    } })).record;
    assert.equal(followingSource.id, '9000000000001');
    const publicationRepository = await first.backend.get({ path: '/mindstream/publication' });
    const publication = (await publicationRepository.create({ record: {
      id: '1',
      source_id: source.id, source_item_hash: 'a'.repeat(64), source_url: 'https://example.test/item',
      rss_title: 'Test item', rss_guid: 'test-item', rss_published_at: timestamp, discovered_at: timestamp,
    } })).record;
    assert.equal(publication.status, 'extract_pending');

    const embeddingsRepository = await first.backend.get({ path: '/mindstream/embedding' });
    const vector = Array.from({ length: 1536 }, () => 0);
    vector[0] = 0.1;
    vector[1] = 1e-45;
    vector[2] = 1.5;
    await embeddingsRepository.create({ record: {
      publication_id: publication.id, overview_embedding: vector, annotation_embedding: vector, created_at: timestamp,
    } });
    const embeddings = (await embeddingsRepository.read({ key: { kind: 'primary', values: { publication_id: publication.id } } })).record;
    assert.deepEqual(embeddings.overview_embedding.slice(0, 3), [Math.fround(0.1), Math.fround(1e-45), 1.5]);
    assert.deepEqual(embeddings.annotation_embedding.slice(0, 3), [Math.fround(0.1), Math.fround(1e-45), 1.5]);
    assert.equal(embeddings.created_at, timestamp);

    const identityRepository = await first.backend.get({ path: '/mindstream/identity' });
    const identity = (await identityRepository.create({ record: {
      identity_uuid: '00000000-0000-4000-8000-000000000001', registered_at: timestamp,
    } })).record;
    const attentionRepository = await first.backend.get({ path: '/mindstream/attention' });
    await attentionRepository.create({ record: {
      identity_id: identity.id, publication_id: publication.id, attention_type: 'overview_view', created_at: timestamp,
    } });

    const foreignKeys = (await admin.query(
      `SELECT conname, confdeltype, confupdtype
       FROM pg_constraint c
       JOIN pg_class t ON t.oid = c.conrelid
       JOIN pg_namespace n ON n.oid = t.relnamespace
       WHERE n.nspname = $1 AND c.contype = 'f'
       ORDER BY conname`,
      [schema],
    )).rows;
    const domainActions = foreignKeys.filter(({ conname }) => conname.startsWith('mindstream_'));
    assert.equal(domainActions.length, 6);
    for (const foreignKey of domainActions) assert.equal(foreignKey.confupdtype, 'c', foreignKey.conname);
    assert.equal(domainActions.filter(({ confdeltype }) => confdeltype === 'c').length, 5);
    assert.equal(domainActions.filter(({ confdeltype }) => confdeltype === 'r' || confdeltype === 'a').length, 1);

    await assert.rejects(admin.query(
      `INSERT INTO "${schema}".mindstream_attention (identity_id, publication_id, attention_type, created_at) VALUES ($1, $2, 'invalid', $3)`,
      [identity.id, publication.id, timestamp],
    ));
    await assert.rejects(admin.query(
      `UPDATE "${schema}".mindstream_attention SET attention_type = 'invalid' WHERE identity_id = $1`,
      [identity.id],
    ));
    await assert.rejects(admin.query(`DELETE FROM "${schema}".mindstream_source WHERE id = $1`, [source.id]));

    const updatedSourceId = (BigInt(source.id) + 1000000n).toString();
    await admin.query(`UPDATE "${schema}".mindstream_source SET id = $1 WHERE id = $2`, [updatedSourceId, source.id]);
    const cascadedSourceId = await admin.query(
      `SELECT source_id FROM "${schema}".mindstream_publication WHERE id = $1`, [publication.id],
    );
    assert.equal(cascadedSourceId.rows[0].source_id, updatedSourceId);

    const extractionRepository = await first.backend.get({ path: '/mindstream/extraction' });
    await extractionRepository.create({ record: {
      publication_id: publication.id, html: null, md_text: 'cascade child', created_at: timestamp,
    } });
    const summaryRepository = await first.backend.get({ path: '/mindstream/summary' });
    await summaryRepository.create({ record: {
      publication_id: publication.id, overview: 'cascade overview', annotation: 'cascade annotation', created_at: timestamp,
    } });
    await admin.query(`DELETE FROM "${schema}".mindstream_publication WHERE id = $1`, [publication.id]);
    for (const table of ['mindstream_extraction', 'mindstream_summary', 'mindstream_embedding', 'mindstream_attention']) {
      const count = await admin.query(`SELECT count(*) FROM "${schema}"."${table}"`);
      assert.equal(Number(count.rows[0].count), 0, `${table} should cascade on publication delete`);
    }

    const secondPublication = (await publicationRepository.create({ record: {
      id: '2',
      source_id: updatedSourceId, source_item_hash: 'b'.repeat(64), source_url: 'https://example.test/item-2',
      rss_title: 'Second item', rss_guid: 'second-item', discovered_at: timestamp,
    } })).record;
    const secondIdentity = (await identityRepository.create({ record: {
      identity_uuid: '00000000-0000-4000-8000-000000000002', registered_at: timestamp,
    } })).record;
    await attentionRepository.create({ record: {
      identity_id: secondIdentity.id, publication_id: secondPublication.id, attention_type: 'link_click', created_at: timestamp,
    } });
    await admin.query(`DELETE FROM "${schema}".mindstream_identity WHERE id = $1`, [secondIdentity.id]);
    const identityCascade = await admin.query(
      `SELECT count(*) FROM "${schema}".mindstream_attention WHERE identity_id = $1`, [secondIdentity.id],
    );
    assert.equal(Number(identityCascade.rows[0].count), 0);

    await first.storage.close();
    const reopened = await openStorage(schema);
    assert.equal(reopened.history.created, false);
    await reopened.storage.close();

    const assertIncompatibleReopenDoesNotWrite = async () => {
      const inspectLayout = () => admin.query(`SELECT
        (SELECT count(*) FROM "${schema}".dem_application) AS history,
        (SELECT count(*) FROM "${schema}".mindstream_source) AS sources,
        (SELECT count(*) FROM "${schema}".mindstream_publication) AS publications,
        (SELECT count(*) FROM "${schema}".mindstream_attention) AS attention,
        (SELECT format_type(a.atttypid, a.atttypmod)
         FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = '${schema}' AND c.relname = 'mindstream_embedding' AND a.attname = 'overview_embedding') AS embedding_type,
        (SELECT pg_get_constraintdef(c.oid) FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
         WHERE n.nspname = '${schema}' AND t.relname = 'mindstream_publication' AND c.conname = 'mindstream_publication_f_0') AS publication_fk,
        (SELECT pg_get_constraintdef(c.oid) FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
         WHERE n.nspname = '${schema}' AND t.relname = 'mindstream_attention' AND c.conname = 'mindstream_attention_e_attention_type') AS attention_check`);
      const before = await inspectLayout();
      const incompatible = await createContainer({ schema });
      await assert.rejects(
        incompatible.storage.initialize({ hostRoot: projectRoot, scope: 'mindstream' }),
        (error) => error.code === 'UNSUPPORTED',
      );
      const after = await inspectLayout();
      assert.deepEqual(after.rows, before.rows);
    };

    await admin.query(`ALTER TABLE "${schema}".mindstream_attention DROP CONSTRAINT mindstream_attention_e_attention_type`);
    await assertIncompatibleReopenDoesNotWrite();
    await admin.query(`ALTER TABLE "${schema}".mindstream_attention ADD CONSTRAINT mindstream_attention_e_attention_type CHECK (attention_type IN ('overview_view', 'link_click', 'link_click_after_overview', 'invalid'))`);
    await assertIncompatibleReopenDoesNotWrite();
    await admin.query(`ALTER TABLE "${schema}".mindstream_attention DROP CONSTRAINT mindstream_attention_e_attention_type`);
    await admin.query(`ALTER TABLE "${schema}".mindstream_attention ADD CONSTRAINT mindstream_attention_e_attention_type CHECK (attention_type IN ('overview_view', 'link_click', 'link_click_after_overview'))`);

    await admin.query(`ALTER TABLE "${schema}".mindstream_publication DROP CONSTRAINT mindstream_publication_f_0`);
    await assertIncompatibleReopenDoesNotWrite();
    await admin.query(`ALTER TABLE "${schema}".mindstream_publication ADD CONSTRAINT mindstream_publication_f_0 FOREIGN KEY (source_id) REFERENCES "${schema}".mindstream_source(id) ON UPDATE CASCADE ON DELETE CASCADE`);
    await assertIncompatibleReopenDoesNotWrite();
    await admin.query(`ALTER TABLE "${schema}".mindstream_publication DROP CONSTRAINT mindstream_publication_f_0`);
    await admin.query(`ALTER TABLE "${schema}".mindstream_publication ADD CONSTRAINT mindstream_publication_f_0 FOREIGN KEY (source_id) REFERENCES "${schema}".mindstream_source(id) ON UPDATE CASCADE ON DELETE NO ACTION`);

    await admin.query(`ALTER TABLE "${schema}".mindstream_embedding ALTER COLUMN overview_embedding TYPE text USING overview_embedding::text`);
    await assertIncompatibleReopenDoesNotWrite();
    await admin.query(`ALTER TABLE "${schema}".mindstream_embedding ALTER COLUMN overview_embedding TYPE vector(3) USING overview_embedding::vector(3)`);
    await assertIncompatibleReopenDoesNotWrite();
  });
});

test('DEM-RDB fails before schema writes when pgvector is outside the application search path', async () => {
  await withSchema(async ({ schema, admin }) => {
    const { storage } = await createContainer({ schema, includePublic: false });
    await assert.rejects(storage.initialize({ hostRoot: projectRoot, scope: 'mindstream' }));
    const tables = await admin.query(
      'SELECT tablename FROM pg_tables WHERE schemaname = $1', [schema],
    );
    assert.deepEqual(tables.rows, []);
  });
});

test('PostgreSQL feed and scoring-vector APIs page canonical timestamps and decode native vectors', async () => {
  await withSchema(async ({ schema, admin }) => {
    const { container, storage, backend } = await openStorage(schema);
    try {
      container.register('Mindstream_Back_Storage_Database$', {
        get: () => storage.getClient(),
        getBackend: () => backend,
      });
      container.register('Mindstream_Back_Logger$', { debug() {}, info() {}, exception() {} });
      const feedApi = await container.get('Mindstream_Back_Web_Api_FeedView$');
      const scoringVectorsApi = await container.get('Mindstream_Back_Web_Api_ScoringVectors$');
      const sourceRepository = await backend.get({ path: '/mindstream/source' });
      const source = (await sourceRepository.create({ record: {
        id: '1',
        code: 'feed-test', url: 'https://example.test/feed', name: 'Feed test', description: null,
        is_active: true, created_at: timestamp, updated_at: timestamp,
      } })).record;
      const publicationRepository = await backend.get({ path: '/mindstream/publication' });
      const publicationStore = await container.get('Mindstream_Back_Process_Publication_Store$');
      const summaryStore = await container.get('Mindstream_Back_Process_Publication_SummaryStore$');
      const embeddingStore = await container.get('Mindstream_Back_Process_Publication_EmbeddingStore$');
      const firstOverviewEmbedding = Array.from({ length: 1536 }, (_, component) => 1 + (component + 1) / 100);
      const firstAnnotationEmbedding = firstOverviewEmbedding.map((component) => -component);
      const ids = [];

      for (let index = 0; index < 52; index++) {
        const microseconds = index === 50 ? 123407 : 123456 - index;
        const publicationTime = `2026-11-23T12:34:56.${String(microseconds).padStart(6, '0')}Z`;
        const publication = (await publicationRepository.create({ record: {
          id: String(index + 1),
          source_id: source.id,
          source_item_hash: String(index).padStart(64, '0'),
          source_url: `https://example.test/item/${index}`,
          rss_title: `Feed item ${index}`,
          rss_guid: `feed-item-${index}`,
          rss_published_at: publicationTime,
          discovered_at: timestamp,
        } })).record;
        ids.push(publication.id);
        const overviewEmbedding = Array.from({ length: 1536 }, (_, component) => (index + 1) + (component + 1) / 100);
        const annotationEmbedding = overviewEmbedding.map((component) => -component);
        await summaryStore.saveSummary({
          publicationId: publication.id,
          overview: `Overview ${index}`,
          annotation: `Annotation ${index}`,
        });
        await embeddingStore.saveEmbeddings({
          publicationId: publication.id,
          overviewEmbedding,
          annotationEmbedding,
        });
        await publicationStore.updateStatus({ id: publication.id, status: 'embedding_done' });
      }

      const retainedSummary = await summaryStore.saveSummary({
        publicationId: ids[0], overview: 'Changed overview', annotation: 'Changed annotation',
      });
      assert.equal(retainedSummary.overview, 'Overview 0');
      const changedVector = Array.from({ length: 1536 }, () => 0.2);
      const retainedEmbedding = await embeddingStore.saveEmbeddings({
        publicationId: ids[0], overviewEmbedding: changedVector, annotationEmbedding: changedVector,
      });
      assert.deepEqual(retainedEmbedding.overview_embedding, firstOverviewEmbedding.map(Math.fround));
      assert.deepEqual(retainedEmbedding.annotation_embedding, firstAnnotationEmbedding.map(Math.fround));

      const firstPage = await feedApi.getFeedView();
      assert.equal(firstPage.items.length, 50);
      const expectedFirstPageIds = [...ids.slice(0, 49), ids[50]].map(Number);
      assert.deepEqual(firstPage.items.map(({ id }) => id), expectedFirstPageIds);
      assert.equal(firstPage.cursor.id, Number(ids[50]));
      assert.equal(firstPage.cursor.publishedAt, '2026-11-23T12:34:56.123407Z');
      assert.equal(Object.hasOwn(firstPage.items[0], 'embeddings'), false);
      assert.ok(firstPage.items[0].scoringVectorRevision);
      assert.notEqual(firstPage.items[0].scoringVectorRevision, firstPage.items[1].scoringVectorRevision);

      const secondPage = await feedApi.getFeedView({ cursor: firstPage.cursor });
      assert.deepEqual(secondPage.items.map(({ id }) => id), [Number(ids[49]), Number(ids[51])]);
      assert.equal(secondPage.cursor.publishedAt, '2026-11-23T12:34:56.123405Z');

      const scoringVectors = await scoringVectorsApi.getScoringVectors([Number(ids[49]), Number(ids[51]), 999999]);
      assert.deepEqual(scoringVectors.items.map(({ publicationId }) => publicationId), [Number(ids[49]), Number(ids[51])]);
      assert.notDeepEqual(scoringVectors.items[0].vector, scoringVectors.items[1].vector);
      assert.notEqual(scoringVectors.items[0].vector[0], scoringVectors.items[1].vector[0]);
      for (const item of scoringVectors.items) {
        const digest = await storage.getClient().raw(
          `SELECT md5(coalesce(overview_embedding::text, '') || ':' || coalesce(annotation_embedding::text, '')) AS revision
           FROM mindstream_embedding WHERE publication_id = ?`,
          [item.publicationId],
        );
        assert.equal(item.revision, digest.rows[0].revision);
        assert.equal(item.vector.length, 1536);
      }

      const permalink = await feedApi.getFeedView({ publicationId: Number(ids[51]) });
      assert.equal(permalink.items.length, 1);
      assert.equal(permalink.items[0].id, Number(ids[51]));
      assert.equal(permalink.cursor, undefined);

      const targetId = Number(ids[51]);
      const neighborId = Number(ids[49]);
      const client = storage.getClient();
      const expectCorruptReadToFail = async (pattern) => {
        await assert.rejects(() => feedApi.getFeedView({ cursor: firstPage.cursor }), pattern);
        await assert.rejects(() => feedApi.getFeedView({ publicationId: targetId }), pattern);
        await assert.rejects(() => scoringVectorsApi.getScoringVectors([neighborId, targetId]), pattern);
      };

      await client('mindstream_summary').where({ publication_id: targetId }).delete();
      await expectCorruptReadToFail(/non-empty string|missing summary artifacts/u);
      await admin.query(
        `INSERT INTO "${schema}".mindstream_summary (publication_id, annotation, overview, created_at) VALUES ($1, $2, $3, $4)`,
        [targetId, 'Annotation restored', 'Overview restored', timestamp],
      );
      for (const field of ['annotation', 'overview']) {
        await admin.query(`ALTER TABLE "${schema}".mindstream_summary ALTER COLUMN ${field} DROP NOT NULL`);
        await client('mindstream_summary').where({ publication_id: targetId }).update({ [field]: null });
        await expectCorruptReadToFail(/non-empty string|missing summary artifacts/u);
        await client('mindstream_summary').where({ publication_id: targetId }).update({ [field]: `${field} restored` });
        await admin.query(`ALTER TABLE "${schema}".mindstream_summary ALTER COLUMN ${field} SET NOT NULL`);
      }
      for (const field of ['annotation_embedding', 'overview_embedding']) {
        await admin.query(`ALTER TABLE "${schema}".mindstream_embedding ALTER COLUMN ${field} DROP NOT NULL`);
        await client('mindstream_embedding').where({ publication_id: targetId }).update({ [field]: null });
        await expectCorruptReadToFail(/embedding/u);
        await client('mindstream_embedding').where({ publication_id: targetId }).update({ [field]: client.raw('array_fill(0::real, ARRAY[1536])::vector') });
        await expectCorruptReadToFail(/embedding/u);
        const validVector = field === 'annotation_embedding' ? firstAnnotationEmbedding : firstOverviewEmbedding;
        await client('mindstream_embedding').where({ publication_id: targetId }).update({ [field]: client.raw('?::vector', [JSON.stringify(validVector)]) });
        await admin.query(`ALTER TABLE "${schema}".mindstream_embedding ALTER COLUMN ${field} SET NOT NULL`);
      }
    } finally {
      await storage.close();
    }
  });
});

test('PostgreSQL attention ingress is idempotent under concurrent duplicate writes', async () => {
  await withSchema(async ({ schema, admin }) => {
    const { container, storage, backend } = await openStorage(schema);
    try {
      container.register('Mindstream_Back_Storage_Database$', {
        get: () => storage.getClient(),
      });
      const sourceRepository = await backend.get({ path: '/mindstream/source' });
      const source = (await sourceRepository.create({ record: {
        id: '1',
        code: 'attention-test', url: 'https://example.test/attention', name: 'Attention test', description: null,
        is_active: true, created_at: timestamp, updated_at: timestamp,
      } })).record;
      const publicationRepository = await backend.get({ path: '/mindstream/publication' });
      const publication = (await publicationRepository.create({ record: {
        id: '1',
        source_id: source.id, source_item_hash: 'c'.repeat(64), source_url: 'https://example.test/attention/item',
        rss_title: 'Attention item', rss_guid: 'attention-item', discovered_at: timestamp,
      } })).record;
      const identityRepository = await backend.get({ path: '/mindstream/identity' });
      const identity = (await identityRepository.create({ record: {
        identity_uuid: '00000000-0000-4000-8000-000000000003', registered_at: timestamp,
      } })).record;
      const ingress = await container.get('Mindstream_Back_Attention_Ingress$');
      const signal = {
        identity: identity.identity_uuid,
        publication_id: Number(publication.id),
        attention_type: 'overview_view',
      };

      const results = await Promise.all(Array.from({ length: 12 }, () => ingress.accept(signal)));
      assert.ok(results.every((result) => result.ok));

      assert.deepEqual(await ingress.accept({ ...signal, identity: '00000000-0000-4000-8000-000000000099' }), {
        ok: false, status: 422, reason: 'identity',
      });
      assert.deepEqual(await ingress.accept({ ...signal, publication_id: 999999 }), {
        ok: false, status: 422, reason: 'publication',
      });

      const rows = await admin.query(
        `SELECT created_at FROM "${schema}".mindstream_attention WHERE identity_id = $1 AND publication_id = $2 AND attention_type = $3`,
        [identity.id, publication.id, 'overview_view'],
      );
      assert.equal(rows.rows.length, 1);
      assert.match(rows.rows[0].created_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/u);

      const firstTimestamp = '2020-01-02T03:04:05.123456Z';
      await admin.query(
        `UPDATE "${schema}".mindstream_attention SET created_at = $1 WHERE identity_id = $2 AND publication_id = $3 AND attention_type = $4`,
        [firstTimestamp, identity.id, publication.id, 'overview_view'],
      );
      assert.deepEqual(await ingress.accept(signal), { ok: true });
      const preserved = await admin.query(
        `SELECT created_at FROM "${schema}".mindstream_attention WHERE identity_id = $1 AND publication_id = $2 AND attention_type = $3`,
        [identity.id, publication.id, 'overview_view'],
      );
      assert.equal(preserved.rows[0].created_at, firstTimestamp);
    } finally {
      await storage.close();
    }
  });
});

test('PostgreSQL publication import rolls back source and publication when extraction storage fails', async () => {
  await withSchema(async ({ schema, admin }) => {
    const { container, storage } = await openStorage(schema);
    try {
      container.register('Mindstream_Back_Storage_Database$', {
        get: () => storage.getClient(),
      });
      container.register('Mindstream_Back_Logger$', { info() {}, exception() {} });
      const importer = await container.get('Mindstream_Back_Ingest_Import$');
      const input = {
        source: { id: 2, code: 'journal', name: 'Journal', url: 'https://example.test/journal' },
        url: 'https://example.test/journal/item',
        title: 'Imported article',
        publishedAt: '2026-11-23T12:34:56Z',
        markdown: 'fail extraction',
      };

      await admin.query(`ALTER TABLE "${schema}".mindstream_extraction
        ADD CONSTRAINT fail_import_test CHECK (md_text <> 'fail extraction')`);
      await assert.rejects(importer.execute(input));
      for (const table of ['mindstream_source', 'mindstream_publication', 'mindstream_extraction']) {
        const rows = await admin.query(`SELECT count(*) FROM "${schema}"."${table}"`);
        assert.equal(Number(rows.rows[0].count), 0, `${table} should roll back with the failed import`);
      }

      await admin.query(`ALTER TABLE "${schema}".mindstream_extraction DROP CONSTRAINT fail_import_test`);
      const successfulInput = { ...input, markdown: 'Imported article text.' };
      const imports = await Promise.all(Array.from({ length: 12 }, () => importer.execute(successfulInput)));
      assert.equal(imports.filter(({ created }) => created).length, 1);
      assert.equal(imports.filter(({ created }) => !created).length, 11);
      assert.equal(Number((await admin.query(`SELECT count(*) FROM "${schema}".mindstream_source`)).rows[0].count), 1);
      assert.equal(Number((await admin.query(`SELECT count(*) FROM "${schema}".mindstream_publication`)).rows[0].count), 1);
      assert.equal(Number((await admin.query(`SELECT count(*) FROM "${schema}".mindstream_extraction`)).rows[0].count), 1);
      assert.deepEqual(await importer.execute(successfulInput), { created: false });
    } finally {
      await storage.close();
    }
  });
});

test('DEM-RDB runs import, summary and embedding processing through the shared connection', async () => {
  await withSchema(async ({ schema }) => {
    const { container, storage, backend } = await openStorage(schema);
    try {
      container.register('Mindstream_Back_Storage_Database$', {
        get: () => storage.getClient(),
        getBackend: () => backend,
      });
      container.register('Mindstream_Back_Logger$', { debug() {}, info() {}, warn() {}, exception() {} });
      container.register('Mindstream_Back_Integration_OpenAi$', {
        async summarize() {
          return { output_text: JSON.stringify({ overview: 'Generated overview', annotation: 'Generated annotation' }) };
        },
        async embed() {
          return { data: [
            { embedding: Array(1536).fill(0.1) },
            { embedding: Array(1536).fill(0.2) },
          ] };
        },
      });

      const importer = await container.get('Mindstream_Back_Ingest_Import$');
      const imported = await importer.execute({
        source: { id: 2, code: 'journal', name: 'Journal', url: 'https://example.test/journal' },
        url: 'https://example.test/journal/processed',
        title: 'Processed article',
        publishedAt: '2026-11-23T12:34:56Z',
        markdown: 'Imported article text for processing.',
      });
      assert.equal(imported.created, true);

      const summarize = await container.get('Mindstream_Back_Process_Generate_Summaries$');
      await summarize.execute();
      const client = storage.getClient();
      let publication = await client('mindstream_publication').where({ id: imported.id }).first();
      assert.equal(publication.status, 'summary_ready');

      const embed = await container.get('Mindstream_Back_Process_Generate_Embeddings$');
      await embed.execute();
      publication = await client('mindstream_publication').where({ id: imported.id }).first();
      assert.equal(publication.status, 'embedding_done');

      const summaryRepository = await backend.get({ path: '/mindstream/summary' });
      const summary = (await summaryRepository.read({ key: { kind: 'primary', values: { publication_id: imported.id } } })).record;
      assert.equal(summary.overview, 'Generated overview');
      assert.equal(summary.annotation, 'Generated annotation');
      const embeddingRepository = await backend.get({ path: '/mindstream/embedding' });
      const embedding = (await embeddingRepository.read({ key: { kind: 'primary', values: { publication_id: imported.id } } })).record;
      assert.equal(embedding.annotation_embedding[0], Math.fround(0.1));
      assert.equal(embedding.overview_embedding[0], Math.fround(0.2));
    } finally {
      await storage.close();
    }
  });
});

test('PostgreSQL retention removes expired publications and cascades without reusing their IDs', async () => {
  await withSchema(async ({ schema, admin }) => {
    const { container, storage, backend } = await openStorage(schema);
    try {
      container.register('Mindstream_Back_Storage_Database$', {get: () => storage.getClient()});
      container.register('Mindstream_Back_Logger$', {info() {}, exception() {}});
      const sourceRepository = await backend.get({path: '/mindstream/source'});
      const source = (await sourceRepository.create({record: {
        id: '1',
        code: 'retention-test', url: 'https://example.test/retention', name: 'Retention test', description: null,
        is_active: true, created_at: timestamp, updated_at: timestamp,
      }})).record;
      const publicationRepository = await backend.get({path: '/mindstream/publication'});
      let nextPublicationId = 1;
      const createPublication = async (hash, publishedAt, discoveredAt) => (await publicationRepository.create({record: {
        id: String(nextPublicationId++),
        source_id: source.id, source_item_hash: hash.repeat(64), source_url: `https://example.test/retention/${hash}`,
        rss_title: hash, rss_guid: hash, rss_published_at: publishedAt, discovered_at: discoveredAt,
      }})).record;
      const recent = await createPublication('a', '2026-08-16T00:00:00.001Z', '2026-11-23T12:34:56.123456Z');
      const expiredPublished = await createPublication('b', '2026-08-15T23:59:59.999Z', '2026-11-23T12:34:56.123456Z');
      const boundary = await createPublication('c', '2026-08-16T00:00:00.000Z', '2026-11-23T12:34:56.123456Z');
      const expiredUndated = await createPublication('d', null, '2026-08-15T00:00:00.000Z');
      const highestBeforeCleanup = BigInt(expiredUndated.id);

      const identityRepository = await backend.get({path: '/mindstream/identity'});
      const identity = (await identityRepository.create({record: {
        identity_uuid: '00000000-0000-4000-8000-000000000004', registered_at: timestamp,
      }})).record;
      const extractionRepository = await backend.get({path: '/mindstream/extraction'});
      const summaryRepository = await backend.get({path: '/mindstream/summary'});
      const embeddingRepository = await backend.get({path: '/mindstream/embedding'});
      const attentionRepository = await backend.get({path: '/mindstream/attention'});
      const oldPublications = [expiredPublished, boundary, expiredUndated];
      const vector = Array(1536).fill(0.25);
      for (const publication of oldPublications) {
        await extractionRepository.create({record: {
          publication_id: publication.id, html: null, md_text: 'expired text', created_at: timestamp,
        }});
        await summaryRepository.create({record: {
          publication_id: publication.id, overview: 'expired overview', annotation: 'expired annotation', created_at: timestamp,
        }});
        await embeddingRepository.create({record: {
          publication_id: publication.id, overview_embedding: vector, annotation_embedding: vector, created_at: timestamp,
        }});
        await attentionRepository.create({record: {
          identity_id: identity.id, publication_id: publication.id, attention_type: 'overview_view', created_at: timestamp,
        }});
      }
      await attentionRepository.create({record: {
        identity_id: identity.id, publication_id: recent.id, attention_type: 'overview_view', created_at: timestamp,
      }});

      const cleanup = await container.get('Mindstream_Back_Process_Publication_RetentionCleanup$');
      const now = new Date('2026-11-24T00:00:00.000Z');
      assert.deepEqual(await cleanup.execute({now}), {deleted: 3, cutoff: '2026-08-16T00:00:00.000000Z'});
      assert.deepEqual(await cleanup.execute({now}), {deleted: 0, cutoff: '2026-08-16T00:00:00.000000Z'});

      const client = storage.getClient();
      assert.deepEqual((await client('mindstream_publication').select('id')).map(({id}) => String(id)), [recent.id]);
      for (const table of ['mindstream_extraction', 'mindstream_summary', 'mindstream_embedding']) {
        assert.equal(Number((await client(table).count('* as count'))[0].count), 0);
      }
      assert.equal(Number((await client('mindstream_attention').count('* as count'))[0].count), 1);
      assert.equal(Number((await client('mindstream_source').count('* as count'))[0].count), 1);
      assert.equal(Number((await client('mindstream_identity').count('* as count'))[0].count), 1);

      const importer = await container.get('Mindstream_Back_Ingest_Import$');
      const imported = await importer.execute({
        source: {id: 2, code: 'journal', name: 'Journal', url: 'https://example.test/journal'},
        url: 'https://example.test/journal/after-cleanup', title: 'After cleanup',
        publishedAt: new Date().toISOString(), markdown: 'New article after cleanup.',
      });
      assert.equal(imported.created, true);
      assert.ok(BigInt(imported.id) > highestBeforeCleanup);
      const staleIdLookup = await client('mindstream_publication').where({id: expiredUndated.id}).first();
      assert.equal(staleIdLookup, undefined);
      assert.equal(Number((await admin.query(`SELECT count(*) FROM "${schema}".mindstream_publication`)).rows[0].count), 2);
    } finally {
      await storage.close();
    }
  });
});
