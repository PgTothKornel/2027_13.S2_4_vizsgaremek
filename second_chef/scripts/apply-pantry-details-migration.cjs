// Additive migration for pantry details and avoided ingredients:
//   huto.lejarat (expiry date) and huto.megjegyzes (note), and the "kerulendo_alapanyag" table.
// Same definitions as sqlDump.sql. One transaction, can be re-run, stops on a conflicting schema.
const path = require('node:path');
const { Client } = require('pg');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env.local'), quiet: true });
dotenv.config({ path: path.join(__dirname, '../.env'), quiet: true });

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL or DIRECT_URL is required');
  const client = new Client({ connectionString, connectionTimeoutMillis: 15000 });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(20261208, 3)');
    const columns = (await client.query(`SELECT table_name, column_name, data_type FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name IN ('huto', 'kerulendo_alapanyag')`)).rows;
    const has = (table, column) => columns.find(row => row.table_name === table && row.column_name === column);
    const changes = [];

    const expected = { lejarat: ['date', 'DATE'], megjegyzes: ['character varying', 'VARCHAR(160)'] };
    for (const [column, [type, sqlType]] of Object.entries(expected)) {
      const found = has('huto', column);
      if (!found) {
        await client.query(`ALTER TABLE "huto" ADD COLUMN "${column}" ${sqlType} NULL`);
        changes.push(`huto.${column}`);
      } else if (found.data_type !== type) {
        throw new Error(`huto.${column} exists with type ${found.data_type}: inspect it before continuing.`);
      }
    }

    const avoided = columns.filter(row => row.table_name === 'kerulendo_alapanyag').map(row => row.column_name).sort();
    if (!avoided.length) {
      await client.query(`CREATE TABLE "kerulendo_alapanyag"(
          "fiok_id" INTEGER NOT NULL,
          "alapanyag_id" INTEGER NOT NULL,
          PRIMARY KEY ("fiok_id", "alapanyag_id"),
          CONSTRAINT "kerulendo_alapanyag_fiok_id_foreign" FOREIGN KEY ("fiok_id") REFERENCES "fiok"("id") ON DELETE CASCADE,
          CONSTRAINT "kerulendo_alapanyag_alapanyag_id_foreign" FOREIGN KEY ("alapanyag_id") REFERENCES "alapanyag"("id"))`);
      changes.push('kerulendo_alapanyag');
    } else if (avoided.join() !== 'alapanyag_id,fiok_id') {
      throw new Error(`Table kerulendo_alapanyag exists with different columns (${avoided.join(', ')}): inspect it before continuing.`);
    }

    await client.query('COMMIT');
    console.log(changes.length ? `Pantry details migration applied (${changes.join(', ')}); existing data retained.`
      : 'Pantry details schema already up to date.');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error('Migration failed:', error.constructor === Error ? error.message : (error.code || error.name));
  process.exitCode = 1;
});
