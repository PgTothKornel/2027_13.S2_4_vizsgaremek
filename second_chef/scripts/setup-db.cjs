// Builds a fresh database from dokumentacio/database: sqlDump.sql (schema), then seed.sql (demo data).
// Safe by default: an existing schema is left alone and seed.sql, which empties every table, only runs on an
// empty database or when --reset-data is given explicitly.
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env.local'), quiet: true });
dotenv.config({ path: path.join(__dirname, '../.env'), quiet: true });

const databaseDir = path.join(__dirname, '../../dokumentacio/database');
const readSql = name => fs.readFileSync(path.join(databaseDir, name), 'utf8');

async function main() {
  const resetData = process.argv.includes('--reset-data');
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL or DIRECT_URL is required');
  const client = new Client({ connectionString, connectionTimeoutMillis: 15000 });
  await client.connect();
  try {
    const { rows } = await client.query("SELECT to_regclass('public.fiok') IS NOT NULL AS exists");
    if (rows[0].exists) {
      console.log('Schema already exists; sqlDump.sql skipped. For older databases run the apply-*-migration scripts.');
    } else {
      await client.query('BEGIN');
      await client.query(readSql('sqlDump.sql'));
      await client.query('COMMIT');
      console.log('Schema created from sqlDump.sql.');
    }
    const accounts = Number((await client.query('SELECT COUNT(*) AS n FROM "fiok"')).rows[0].n);
    if (accounts > 0 && !resetData) {
      console.log(`The database already holds ${accounts} account(s); seed.sql skipped. Use --reset-data to replace ALL data with the demo data.`);
      return;
    }
    await client.query(readSql('seed.sql'));
    console.log('Demo data loaded from seed.sql.');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error('Database setup failed:', error.code || error.message);
  process.exitCode = 1;
});
