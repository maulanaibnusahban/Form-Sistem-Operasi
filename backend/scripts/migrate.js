import { readFile } from 'node:fs/promises';
import { pool } from '../db.js';

try {
  const [[{ database_name }]] = await pool.query('SELECT DATABASE() AS database_name');
  const migration = await readFile(new URL('../migrations/001_admin_tables.sql', import.meta.url), 'utf8');
  const statements = migration.split(';').map((statement) => statement.trim()).filter(Boolean);

  for (const statement of statements) {
    await pool.query(statement);
  }

  console.log(`[MIGRATION] Tabel administrator dan sesi siap di database ${database_name}.`);
} catch (error) {
  console.error('[MIGRATION] Gagal menjalankan migration:', error.code || error.name);
  process.exitCode = 1;
} finally {
  await pool.end();
}
