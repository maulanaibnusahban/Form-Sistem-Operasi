import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { pool } from '../db.js';
import { createAdminAccount } from '../utils/adminAccounts.js';
import { MIN_ADMIN_PASSWORD_LENGTH } from '../utils/adminValidators.js';

let readline;

try {
  if (!process.stdin.isTTY) {
    throw new Error('Jalankan script melalui terminal interaktif untuk memasukkan password secara aman.');
  }

  let muted = false;
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) process.stdout.write(chunk, encoding);
      callback();
    },
  });
  readline = createInterface({ input: process.stdin, output, terminal: true });

  async function askPassword(label) {
    process.stdout.write(label);
    muted = true;
    try {
      return await readline.question('');
    } finally {
      muted = false;
      process.stdout.write('\n');
    }
  }

  const [[{ database_name }]] = await pool.query('SELECT DATABASE() AS database_name');
  console.log(`Pembuatan administrator pada database ${database_name}`);
  const name = await readline.question('Nama administrator: ');
  const username = await readline.question('Username: ');
  const email = await readline.question('Email: ');
  const password = await askPassword(`Password (minimal ${MIN_ADMIN_PASSWORD_LENGTH} karakter): `);
  const confirmation = await askPassword('Ulangi password: ');

  if (password !== confirmation) {
    throw new Error('Konfirmasi password tidak cocok.');
  }

  const admin = await createAdminAccount({ name, username, email, password });
  console.log(`[ADMIN] Akun ${admin.username} berhasil dibuat.`);
} catch (error) {
  console.error('[ADMIN]', error.code ? 'Gagal mengakses database. Jalankan migration terlebih dahulu.' : error.message);
  process.exitCode = 1;
} finally {
  readline?.close();
  await pool.end();
}
