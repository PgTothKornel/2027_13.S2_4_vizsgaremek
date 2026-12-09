// Additive migration for the swipe deck: the "recept_ertekeles" table (liked / not wanted per account and recipe).
// Same definition as sqlDump.sql. One transaction, can be re-run, stops on a conflicting schema.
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
    await client.query('SELECT pg_advisory_xact_lock(20261208, 4)');
    const columns = (await client.query(`SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'recept_ertekeles' ORDER BY column_name`)).rows.map(row => row.column_name);
    let created = false;
    if (!columns.length) {
      await client.query(`CREATE TABLE "recept_ertekeles"(
          "fiok_id" INTEGER NOT NULL,
          "recept_id" INTEGER NOT NULL,
          "tetszik" BOOLEAN NOT NULL,
          "letrehozva" TIMESTAMP(0) WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY ("fiok_id", "recept_id"),
          CONSTRAINT "recept_ertekeles_fiok_id_foreign" FOREIGN KEY ("fiok_id") REFERENCES "fiok"("id") ON DELETE CASCADE,
          CONSTRAINT "recept_ertekeles_recept_id_foreign" FOREIGN KEY ("recept_id") REFERENCES "recept"("id") ON DELETE CASCADE)`);
      await client.query('CREATE INDEX "recept_ertekeles_recept_id_idx" ON "recept_ertekeles" ("recept_id")');
      created = true;
    } else if (columns.join() !== 'fiok_id,letrehozva,recept_id,tetszik') {
      throw new Error(`Table recept_ertekeles exists with different columns (${columns.join(', ')}): inspect it before continuing.`);
    }
    await client.query('COMMIT');
    console.log(created ? 'Ratings migration applied (recept_ertekeles); existing data retained.' : 'Ratings schema already up to date.');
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
