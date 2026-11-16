const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function runMigrations() {
  const command = process.argv[2] || 'up';
  const migrationsDir = path.join(__dirname, '../../migrations');

  console.log(`[Database Migration] Connecting to ${process.env.DB_NAME || 'teamforge_db'} on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}...`);

  const client = await pool.connect();

  try {
    // 1. Ensure migrations tracking table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Read all .sql files in migrations directory
    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    // 3. Fetch already applied migrations
    const { rows: appliedRows } = await client.query('SELECT name, applied_at FROM schema_migrations ORDER BY id ASC;');
    const appliedNames = new Set(appliedRows.map(r => r.name));

    if (command === 'status') {
      console.log('\n--- Migration Status ---');
      for (const file of files) {
        const isApplied = appliedNames.has(file);
        const record = appliedRows.find(r => r.name === file);
        console.log(`${isApplied ? '[APPLIED]' : '[PENDING]'} ${file} ${isApplied ? `(applied at ${record.applied_at.toISOString()})` : ''}`);
      }
      return;
    }

    if (command === 'up') {
      let newlyAppliedCount = 0;
      for (const file of files) {
        if (!appliedNames.has(file)) {
          console.log(`Applying migration: ${file}...`);
          const sqlPath = path.join(migrationsDir, file);
          const sql = fs.readFileSync(sqlPath, 'utf8');

          await client.query('BEGIN');
          try {
            await client.query(sql);
            await client.query('INSERT INTO schema_migrations (name) VALUES ($1);', [file]);
            await client.query('COMMIT');
            console.log(`✓ Successfully applied: ${file}`);
            newlyAppliedCount++;
          } catch (err) {
            await client.query('ROLLBACK');
            console.error(`✗ Error applying migration ${file}:`, err.message);
            throw err;
          }
        }
      }

      if (newlyAppliedCount === 0) {
        console.log('Database is up to date. No pending migrations.');
      } else {
        console.log(`\nAll ${newlyAppliedCount} migration(s) applied successfully.`);
      }
    }
  } catch (err) {
    console.error('\nMigration Failed:');
    if (err.code === '28P01') {
      console.error('Password authentication failed for user. Please verify DB_PASSWORD in server/.env.');
    } else if (err.code === '3D000') {
      console.error(`Database "${process.env.DB_NAME || 'teamforge_db'}" does not exist.`);
      console.error('Please create it first in pgAdmin 4 or using:');
      console.error('  createdb -U postgres teamforge_db');
    } else if (err.code === 'ECONNREFUSED') {
      console.error('Connection refused. Ensure the PostgreSQL 17 Windows service is running.');
    } else {
      console.error(err.message);
    }
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
