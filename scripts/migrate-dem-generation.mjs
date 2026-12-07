import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Container from '@teqfw/di';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scope = 'mindstream';
const expectedAffected = [
  ['dem_snapshot', '/dem/snapshot'],
  ['dem_application', '/dem/application'],
  ['mindstream_identity', '/mindstream/identity'],
];
const expectedTables = [
  'dem_application', 'dem_snapshot', 'mindstream_attention', 'mindstream_embedding', 'mindstream_extraction',
  'mindstream_identity', 'mindstream_publication', 'mindstream_source', 'mindstream_summary',
];
const BIGINT_MAX = 9223372036854775807n;

const fail = (message) => { throw new Error(message); };

const parseArgs = () => {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: npm run db:migrate:dem-generation -- --apply --expected-current-fingerprint=<fingerprint>');
    console.log('Requires TEQFW_DEM_RDB PostgreSQL settings in process environment. Run only during a maintenance window after a verified backup.');
    process.exit(0);
  }
  if (args.length !== 2 || !args.includes('--apply')) {
    fail('Refusing to connect. Pass --apply and --expected-current-fingerprint=<fingerprint> explicitly.');
  }
  const fingerprintArg = args.find((item) => item.startsWith('--expected-current-fingerprint='));
  const expectedFingerprint = fingerprintArg?.slice('--expected-current-fingerprint='.length);
  if (!expectedFingerprint) fail('A nonempty --expected-current-fingerprint is required.');
  return { expectedFingerprint };
};

const makeContainer = async () => {
  const container = new Container({ namespaces: [
    { prefix: 'TeqFw_Cfg_', target: path.join(projectRoot, 'node_modules/@teqfw/cfg/src'), defaultExt: '.mjs' },
    { prefix: 'TeqFw_Dem_', target: path.join(projectRoot, 'node_modules/@teqfw/dem/src'), defaultExt: '.mjs' },
    { prefix: 'TeqFw_Dem_RDb_', target: path.join(projectRoot, 'node_modules/@teqfw/dem-rdb/src'), defaultExt: '.mjs' },
  ] });
  const loader = await container.get('TeqFw_Cfg_Loader$');
  const processEnv = await container.get('TeqFw_Cfg_Source_ProcessEnv$');
  await loader.load([processEnv.create(process.env, 'process-env')]);
  return container;
};

const compileTarget = async (container) => {
  const registry = await container.get('TeqFw_Dem_Registry$');
  const vectorTypes = await container.get('TeqFw_Dem_RDb_Type_Vector_Provider$');
  registry.register(vectorTypes.getDefinitions());
  registry.finalize();
  const acquisition = await container.get('TeqFw_Dem_Acquire$');
  const inputs = await acquisition.exec({ hostRoot: projectRoot });
  const compiler = await container.get('TeqFw_Dem_Compile$');
  const compilation = await compiler.exec(inputs);
  compiler.assertResult({ value: compilation });
  const vectorHandler = await container.get('TeqFw_Dem_RDb_Type_Vector_Handler$');
  const runtime = await (await container.get('TeqFw_Dem_Repository_Runtime$')).bind({
    model: compilation.model, registry, handlers: [vectorHandler],
  });
  return { compilation, runtime };
};

const qname = (name) => `"public"."${name.replaceAll('"', '""')}"`;
const restartSequence = async (trx, table, column, next) => {
  if (next > BIGINT_MAX) fail(`Cannot restart ${table}.${column}: bigint identity space is exhausted.`);
  await trx.raw(`ALTER TABLE ${qname(table)} ALTER COLUMN "${column}" RESTART WITH ${next.toString()}`);
};

const runMigration = async ({ container, expectedFingerprint, compilation, runtime }) => {
  const config = await container.get('TeqFw_Dem_RDb_Config$');
  const dbConfig = config.get();
  if (dbConfig.client !== 'pg' || dbConfig.searchPath?.[0] !== 'public') {
    fail('This migration requires PostgreSQL with public as the first configured search path.');
  }
  const connection = await container.get('TeqFw_Dem_RDb_Connection$');
  await connection.init(dbConfig);
  const knex = connection.getClient();
  const adapter = await container.get('TeqFw_Dem_RDb_Adapter$');
  try {
    return await knex.transaction(async (trx) => {
      await trx.raw("SELECT pg_advisory_xact_lock(hashtextextended('mindstream_publication', 0))");
      await trx.raw(`LOCK TABLE ${expectedTables.map(qname).join(', ')} IN ACCESS EXCLUSIVE MODE`);

      const { rows: schemaRows } = await trx.raw('SELECT current_schema() AS name');
      if (schemaRows[0]?.name !== 'public') fail('The active PostgreSQL schema is not public.');
      const { rows: tables } = await trx.raw(
        "SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
      );
      if (JSON.stringify(tables.map(({ name }) => name)) !== JSON.stringify([...expectedTables].sort())) {
        fail('Production table set differs from the expected Mindstream DEM model.');
      }

      const history = await trx.raw(
        `SELECT a.id, a.target_id, a.outcome, s.fingerprint
         FROM ${qname('dem_application')} a
         JOIN ${qname('dem_snapshot')} s ON s.id = a.target_id
         WHERE a.scope = ? ORDER BY a.id DESC LIMIT 1 FOR UPDATE OF a, s`,
        [scope],
      );
      const current = history.rows[0];
      if (!current || current.outcome !== 'confirmed') fail('The latest Mindstream DEM history row is not confirmed.');
      if (current.fingerprint !== expectedFingerprint) fail('The stored current fingerprint does not match the explicitly supplied expected fingerprint.');
      if (current.fingerprint === compilation.fingerprint) fail('The target model is already confirmed; no migration is needed.');

      const oldCounts = new Map();
      for (const table of expectedTables.filter((name) => !['dem_application', 'dem_snapshot'].includes(name))) {
        const { rows } = await trx.raw(`SELECT count(*)::text AS count FROM ${qname(table)}`);
        oldCounts.set(table, rows[0].count);
      }

      const identityState = await trx.raw(
        `SELECT c.relname AS table_name, a.attidentity AS identity_mode,
                pg_get_serial_sequence(format('%I.%I', n.nspname, c.relname), a.attname) AS sequence_name
         FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
         JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'id' AND a.attnum > 0 AND NOT a.attisdropped
         WHERE n.nspname = 'public' AND c.relname = ANY(?) ORDER BY c.relname`,
        [expectedAffected.map(([table]) => table)],
      );
      if (identityState.rows.length !== expectedAffected.length || identityState.rows.some((row) => row.identity_mode || row.sequence_name)) {
        fail('Expected dem_snapshot.id, dem_application.id, and mindstream_identity.id to be plain non-generated bigint columns before migration.');
      }

      for (const table of ['mindstream_source', 'mindstream_publication']) {
        const { rows } = await trx.raw(
          `SELECT a.attidentity AS identity_mode,
                  pg_get_serial_sequence(format('%I.%I', n.nspname, c.relname), a.attname) AS sequence_name
           FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'id' AND a.attnum > 0 AND NOT a.attisdropped
           WHERE n.nspname = 'public' AND c.relname = ?`, [table],
        );
        if (!rows.length || rows[0].identity_mode || rows[0].sequence_name) {
          fail(`${table}.id already has a generated identity or owned sequence; expected target schema has neither.`);
        }
      }

      const publicationSequence = await trx.raw(
        `SELECT to_regclass('public.mindstream_publication_id_seq') IS NOT NULL AS sequence_exists,
                (SELECT seqincrement::text FROM pg_sequence WHERE seqrelid = to_regclass('public.mindstream_publication_id_seq')) AS increment,
                (SELECT seqcycle FROM pg_sequence WHERE seqrelid = to_regclass('public.mindstream_publication_id_seq')) AS cycles`,
      );
      if (!publicationSequence.rows[0]?.sequence_exists || publicationSequence.rows[0].increment !== '1' || publicationSequence.rows[0].cycles) {
        fail('The existing standalone publication allocator sequence is missing or has incompatible options.');
      }

      const restarts = new Map();
      for (const [table] of expectedAffected) {
        const { rows } = await trx.raw(`SELECT COALESCE(MAX(id), 0)::text AS maximum FROM ${qname(table)}`);
        const maximum = BigInt(rows[0].maximum);
        if (maximum >= BIGINT_MAX) fail(`Cannot add identity to ${table}.id: bigint identity space is exhausted.`);
        restarts.set(table, maximum + 1n);
      }

      for (const [table] of expectedAffected) {
        await trx.raw(`ALTER TABLE ${qname(table)} ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY`);
        await restartSequence(trx, table, 'id', restarts.get(table));
      }

      for (const [table, expected] of oldCounts) {
        const { rows } = await trx.raw(`SELECT count(*)::text AS count FROM ${qname(table)}`);
        if (rows[0].count !== expected) fail(`Row count changed unexpectedly in ${table}.`);
      }

      const canonical = JSON.stringify(compilation.canonical);
      const canonicalization = `${compilation.canonical.domain}/${compilation.fingerprint.split(':', 1)[0]}`;
      const provenance = compilation.provenance == null ? null : JSON.stringify(compilation.provenance);
      const snapshotResult = await trx.raw(
        `INSERT INTO ${qname('dem_snapshot')} (canonical, fingerprint, canonicalization, provenance)
         VALUES (?, ?, ?, ?) RETURNING id`,
        [canonical, compilation.fingerprint, canonicalization, provenance],
      );
      const snapshotId = String(snapshotResult.rows[0]?.id ?? '');
      if (!snapshotId) fail('Failed to create the target DEM snapshot.');
      await trx.raw(
        `INSERT INTO ${qname('dem_application')} (scope, source_id, target_id, outcome, evidence)
         VALUES (?, ?, ?, 'confirmed', ?)`,
        [scope, String(current.target_id), snapshotId, 'Host-managed identity migration; target tables validated by DEM-RDB before commit.'],
      );

      const backend = await adapter.open({ model: compilation.model, runtime, connection: { getClient: () => trx } });
      try {
        const initialized = await backend.initialize({ scope, compilation });
        if (initialized.created || String(initialized.application?.target_id) !== snapshotId) {
          fail('DEM-RDB did not confirm the just-written target history as expected.');
        }
      } finally {
        await backend.close();
      }
      return { snapshotId, oldFingerprint: current.fingerprint, newFingerprint: compilation.fingerprint };
    });
  } finally {
    await connection.disconnect();
  }
};

try {
  const { expectedFingerprint } = parseArgs();
  const container = await makeContainer();
  const { compilation, runtime } = await compileTarget(container);
  const result = await runMigration({ container, expectedFingerprint, compilation, runtime });
  console.log(`DEM history migrated and validated: ${result.oldFingerprint} -> ${result.newFingerprint} (snapshot ${result.snapshotId}).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'DEM migration failed.');
  process.exitCode = 1;
}
