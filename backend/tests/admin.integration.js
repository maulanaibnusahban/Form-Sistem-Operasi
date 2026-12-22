import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes, randomInt } from 'node:crypto';
import { readSheet } from 'read-excel-file/node';
import { pool } from '../db.js';
import { createAdminAccount } from '../utils/adminAccounts.js';
import { addDays, jakartaDateKey, jakartaStartUtc } from '../utils/dates.js';

const marker = randomBytes(6).toString('hex');
const letters = Array.from(Buffer.from(marker), (character) => String.fromCharCode(65 + character % 26)).join('');
const username = `qa_${marker}`;
const email = `${username}@example.invalid`;
const password = randomBytes(6).toString('base64url');
const fixtureEmails = [];
const fixtures = [];
const origin = 'http://localhost:5174';
let adminId;
let server;
let closeAdminSessions;
let base;

function passed(message) {
  console.log(`[PASS] ${message}`);
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  if (path.startsWith('/api/admin')) headers.set('Origin', options.origin ?? origin);
  if (options.cookie) headers.set('Cookie', options.cookie);
  if (options.csrfToken) headers.set('X-CSRF-Token', options.csrfToken);
  if (options.body !== undefined && typeof options.body !== 'string') headers.set('Content-Type', 'application/json');
  const response = await fetch(`${base}${path}`, {
    method: options.method || 'GET',
    headers,
    body: typeof options.body === 'string' ? options.body : options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(15000),
  });
  const body = response.headers.get('Content-Type')?.includes('application/json') ? await response.json() : null;
  if (options.status !== undefined) {
    assert.equal(response.status, options.status, `${options.method || 'GET'} ${path}: ${body?.message || response.statusText}`);
  }
  return { response, body };
}

async function login(identifier, cookie) {
  const { response, body } = await request('/api/admin/login', { method: 'POST', body: { identifier, password }, cookie, status: 200 });
  const setCookie = response.headers.getSetCookie().find((header) => header.startsWith('semnasti.admin='));
  assert.ok(setCookie);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Strict/i);
  assert.match(setCookie, /Path=\/api\/admin/i);
  assert.doesNotMatch(setCookie, /;\s*Domain=/i);
  assert.equal(body.data.admin.id, adminId);
  assert.equal(Object.hasOwn(body.data.admin, 'password_hash'), false);
  assert.match(body.data.csrfToken, /^[a-f0-9]{64}$/);
  return { cookie: setCookie.split(';')[0], csrfToken: body.data.csrfToken };
}

function participantPath(params) {
  return `/api/admin/participants?${new URLSearchParams(params)}`;
}

async function createFixture(index) {
  const fixtureEmail = `qa-${marker}-${index}@example.invalid`;
  fixtureEmails.push(fixtureEmail);
  const fixture = {
    nama_lengkap: `Peserta Uji ${letters} ${String.fromCharCode(65 + Math.floor(index / 26))}${String.fromCharCode(65 + index % 26)}`,
    nim: '',
    email: fixtureEmail,
    no_hp: '089999999999',
    program_studi: index % 2 ? 'Sistem Informasi' : 'Teknik Informatika',
  };
  for (let attempt = 0; attempt < 5; attempt++) {
    fixture.nim = `Z99.2099.${String(randomInt(100000)).padStart(5, '0')}`;
    const { response, body } = await request('/api/responden', { method: 'POST', body: fixture });
    if (response.status === 409) continue;
    assert.equal(response.status, 201, 'Pendaftaran peserta pengujian harus berhasil.');
    return { ...fixture, id: body.data.id };
  }
  throw new Error('Gagal menghasilkan NIM pengujian yang unik.');
}

try {
  assert.notEqual(process.env.NODE_ENV, 'production', 'Integration test hanya untuk development.');
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST || 'localhost'), 'Integration test memerlukan database lokal.');
  process.env.ADMIN_ORIGINS = origin;
  process.env.ADMIN_COOKIE_SECURE = 'false';
  const appModule = await import('../index.js');
  closeAdminSessions = appModule.closeAdminSessions;
  server = appModule.app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  process.env.PORT = String(port);
  base = `http://127.0.0.1:${port}`;

  const [[dbInfo]] = await pool.query('SELECT DATABASE() AS name, @@session.time_zone AS time_zone');
  assert.equal(dbInfo.time_zone, '+00:00');
  console.log(`Integration test pada database lokal ${dbInfo.name} (data uji ${marker}).`);
  await request('/api/health', { status: 200 });
  await request('/api/responden', { method: 'POST', body: {}, status: 422 });
  await request('/api/responden', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{', status: 400 });
  await request('/api/responden', { status: 405 });
  passed('Health check, validasi pendaftaran, JSON rusak, dan method publik.');

  for (const path of ['/me', '/dashboard', '/participants', '/participants/program-studi', '/participants/export', '/participants/1']) {
    await request(`/api/admin${path}`, { status: 401 });
  }
  await request('/api/admin/participants/1', { method: 'DELETE', status: 401 });
  await request('/api/admin/logout', { method: 'POST', status: 401 });
  passed('Seluruh endpoint data dan tindakan admin menolak request tanpa sesi.');

  await assert.rejects(createAdminAccount({ name: 'Administrator Uji', username, email, password: '1234567' }), /Password minimal 8 karakter/);
  const admin = await createAdminAccount({ name: 'Administrator Uji', username, email, password });
  adminId = admin.id;
  const [[account]] = await pool.execute('SELECT password_hash FROM admins WHERE id = ?', [adminId]);
  assert.notEqual(account.password_hash, password);
  assert.match(account.password_hash, /^scrypt-v1\$/);
  await assert.rejects(createAdminAccount({ name: 'Administrator Uji', username, email, password }), /sudah terdaftar/);
  await request('/api/admin/login', { method: 'POST', body: { identifier: username, password: 'salah' }, status: 401 });
  await request('/api/admin/login', { method: 'POST', origin: 'http://localhost:5173', body: { identifier: username, password }, status: 403 });
  await request('/api/admin/login', { method: 'POST', body: {}, status: 422 });
  const firstSession = await login(username);
  const current = await login(email, firstSession.cookie);
  await request('/api/admin/me', { cookie: firstSession.cookie, status: 401 });
  const me = await request('/api/admin/me', { ...current, status: 200 });
  assert.equal(me.body.data.admin.username, username);
  assert.equal(me.body.data.csrfToken, current.csrfToken);
  assert.equal(me.response.headers.get('Cache-Control'), 'no-store');
  passed('Seed akun, password hash, login username/email, regenerasi sesi, dan proteksi origin.');

  for (let attempt = 0; attempt < 6; attempt++) {
    await request('/api/admin/login', { method: 'POST', headers: { 'X-Forwarded-For': '127.0.0.23' }, body: { identifier: username, password: 'salah' }, status: attempt < 5 ? 401 : 429 });
  }
  passed('Rate limiting setelah lima percobaan login gagal.');

  for (let index = 0; index < 27; index++) fixtures.push(await createFixture(index));
  await request('/api/responden', { method: 'POST', body: fixtures[0], status: 409 });
  const [[saved]] = await pool.execute('SELECT email, no_hp FROM responden WHERE id = ?', [fixtures[0].id]);
  assert.equal(saved.email, fixtures[0].email);
  assert.equal(saved.no_hp, fixtures[0].no_hp);
  passed('Pendaftaran publik menyimpan data MySQL dan menolak duplikasi.');

  const today = jakartaDateKey();
  const midnight = jakartaStartUtc(today);
  const yesterday = new Date(midnight.getTime() - 1000);
  const outsideWeek = new Date(jakartaStartUtc(addDays(today, -6)).getTime() - 1000);
  for (const [index, fixture] of fixtures.entries()) {
    const date = index === 0 ? yesterday : index === 1 ? outsideWeek : midnight;
    await pool.execute('UPDATE responden SET created_at = ? WHERE id = ? AND email = ?', [date, fixture.id, fixture.email]);
  }
  const formulaFixture = fixtures[26];
  await pool.execute('UPDATE responden SET nama_lengkap = ? WHERE id = ? AND email = ?', ['=SUM(1,2)', formulaFixture.id, formulaFixture.email]);

  const dashboard = await request('/api/admin/dashboard', { ...current, status: 200 });
  const { statistics, trend, programDistribution, recentRegistrations } = dashboard.body.data;
  const [[actual]] = await pool.execute(`SELECT COUNT(*) AS total, COUNT(DISTINCT program_studi) AS programCount,
    COUNT(CASE WHEN created_at >= ? AND created_at < ? THEN 1 END) AS today,
    COUNT(CASE WHEN created_at >= ? AND created_at < ? THEN 1 END) AS lastSevenDays FROM responden`,
    [midnight, jakartaStartUtc(addDays(today, 1)), jakartaStartUtc(addDays(today, -6)), jakartaStartUtc(addDays(today, 1))]);
  for (const key of Object.keys(statistics)) assert.equal(statistics[key], Number(actual[key]));
  assert.equal(trend.length, 7);
  assert.equal(trend[0].date, addDays(today, -6));
  assert.equal(trend[6].date, today);
  assert.equal(trend.reduce((sum, row) => sum + row.count, 0), statistics.lastSevenDays);
  for (const row of trend) {
    const [[count]] = await pool.execute('SELECT COUNT(*) AS total FROM responden WHERE created_at >= ? AND created_at < ?', [jakartaStartUtc(row.date), jakartaStartUtc(addDays(row.date, 1))]);
    assert.equal(row.count, Number(count.total), 'Setiap tanggal harus tersedia, termasuk tanggal tanpa pendaftar.');
  }
  assert.equal(programDistribution.reduce((sum, row) => sum + row.count, 0), statistics.total);
  assert.equal(recentRegistrations.length, 5);
  passed('Statistik aktual, distribusi, tujuh tanggal termasuk nilai nol, dan batas WIB.');

  const search = `qa-${marker}-`;
  const programs = await request('/api/admin/participants/program-studi', { ...current, status: 200 });
  assert.ok(programs.body.data.includes('Teknik Informatika'));
  assert.ok(programs.body.data.includes('Sistem Informasi'));
  for (const [limit, expectedRows, expectedPages] of [[10, 10, 3], [25, 25, 2], [50, 27, 1]]) {
    const list = await request(participantPath({ search, limit, page: 1 }), { ...current, status: 200 });
    assert.equal(list.body.data.length, expectedRows);
    assert.equal(list.body.pagination.total, 27);
    assert.equal(list.body.pagination.totalPages, expectedPages);
  }
  const lastPage = await request(participantPath({ search, limit: 10, page: 999 }), { ...current, status: 200 });
  assert.equal(lastPage.body.pagination.page, 3);
  assert.equal(lastPage.body.data.length, 7);
  for (const term of [fixtures[2].nama_lengkap, fixtures[2].nim, fixtures[2].email]) {
    const found = await request(participantPath({ search: term }), { ...current, status: 200 });
    assert.equal(found.body.pagination.total, 1);
    assert.equal(found.body.data[0].id, fixtures[2].id);
  }
  const filteredQuery = { search, program_studi: 'Teknik Informatika', from: today, to: today, sort: 'name-asc' };
  const filtered = await request(participantPath({ ...filteredQuery, limit: 50 }), { ...current, status: 200 });
  assert.equal(filtered.body.pagination.total, 13);
  const descending = await request(participantPath({ ...filteredQuery, sort: 'name-desc', limit: 50 }), { ...current, status: 200 });
  assert.deepEqual(descending.body.data.map((row) => row.id), [...filtered.body.data].reverse().map((row) => row.id));
  const newest = await request(participantPath({ search, sort: 'newest', limit: 50 }), { ...current, status: 200 });
  const oldest = await request(participantPath({ search, sort: 'oldest', limit: 50 }), { ...current, status: 200 });
  assert.deepEqual(oldest.body.data.map((row) => row.id), [...newest.body.data].reverse().map((row) => row.id));
  for (const params of [{ page: 0 }, { limit: 100 }, { sort: 'id;DROP TABLE' }, { from: '2026-02-30' }, { from: '2026-12-18', to: '2026-12-17' }]) {
    await request(participantPath(params), { ...current, status: 400 });
  }
  await request('/api/admin/participants?limit=10&limit=25', { ...current, status: 400 });
  passed('Search nama/NIM/email, filter gabungan, sorting, pagination 10/25/50 dan validasi query.');

  const exported = await request(`/api/admin/participants/export?${new URLSearchParams({ ...filteredQuery, limit: 10, page: 3 })}`, { ...current, status: 200 });
  assert.match(exported.response.headers.get('Content-Disposition'), /pendaftar-\d{4}-\d{2}-\d{2}\.xlsx/);
  const sheet = await readSheet(Buffer.from(await exported.response.arrayBuffer()), 'Data Pendaftar');
  assert.equal(sheet.length, 14);
  assert.deepEqual(sheet[0], ['ID Pendaftaran', 'Nama Lengkap', 'NIM', 'Email', 'Nomor HP', 'Program Studi', 'Waktu Pendaftaran (WIB)']);
  const formulaRow = sheet.slice(1).find((row) => row[0] === formulaFixture.id);
  assert.equal(typeof formulaRow[1], 'string');
  assert.equal(formulaRow[1], '=SUM(1,2)');
  assert.equal(formulaRow[4], '089999999999');
  passed('Export XLSX seluruh hasil filter, judul kolom, formula sebagai teks, dan nomor HP.');

  const target = fixtures[2];
  const targetPath = `/api/admin/participants/${target.id}`;
  const detail = await request(targetPath, { ...current, status: 200 });
  assert.equal(detail.body.data.email, target.email);
  assert.ok(detail.body.programStudiOptions.includes('Akuntansi'));

  const updateName = { nama_lengkap: 'Peserta Uji Diperbarui' };
  await request(targetPath, { method: 'PATCH', body: updateName, status: 401 });
  await request(targetPath, { method: 'PATCH', cookie: current.cookie, body: updateName, status: 403 });
  await request(targetPath, { method: 'PATCH', ...current, origin: 'http://localhost:5173', body: updateName, status: 403 });
  const preflight = await request(targetPath, { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'PATCH', 'Access-Control-Request-Headers': 'content-type,x-csrf-token' }, status: 204 });
  assert.match(preflight.response.headers.get('Access-Control-Allow-Methods'), /PATCH/);
  for (const body of [{}, { id: target.id }, { created_at: today }, ['nama_lengkap']]) {
    await request(targetPath, { method: 'PATCH', ...current, body, status: 400 });
  }
  const invalidEdit = await request(targetPath, { method: 'PATCH', ...current, body: { nim: 'invalid', email: 'invalid', no_hp: '123', program_studi: 'invalid' }, status: 422 });
  assert.deepEqual(Object.keys(invalidEdit.body.errors).sort(), ['email', 'nim', 'no_hp', 'program_studi']);

  const nimConflict = await request(targetPath, { method: 'PATCH', ...current, body: { nim: fixtures[3].nim }, status: 409 });
  assert.equal(nimConflict.body.errors.nim, 'NIM sudah terdaftar');
  const emailConflict = await request(targetPath, { method: 'PATCH', ...current, body: { email: fixtures[3].email }, status: 409 });
  assert.equal(emailConflict.body.errors.email, 'Email sudah terdaftar');
  assert.deepEqual((await request(targetPath, { ...current, status: 200 })).body.data, detail.body.data);
  passed('Edit dilindungi autentikasi, origin, CSRF, validasi payload dan constraint unik.');

  let newNim;
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `Z99.2099.${String(randomInt(100000)).padStart(5, '0')}`;
    const [rows] = await pool.execute('SELECT id FROM responden WHERE nim = ?', [candidate]);
    if (!rows.length) { newNim = candidate; break; }
  }
  assert.ok(newNim);
  const editedEmail = `qa-${marker}-edited@example.invalid`;
  fixtureEmails.push(editedEmail);
  const edited = { ...updateName, nim: newNim, email: editedEmail, no_hp: '081234567890', program_studi: 'Akuntansi' };
  await request(targetPath, { method: 'PATCH', ...current, body: { ...edited, nama_lengkap: ` ${edited.nama_lengkap} `, nim: newNim.toLowerCase(), email: editedEmail.toUpperCase() }, status: 200 });
  const updated = (await request(targetPath, { ...current, status: 200 })).body.data;
  assert.deepEqual(updated, { ...detail.body.data, ...edited });
  await request(targetPath, { method: 'PATCH', ...current, body: { email: editedEmail }, status: 200 });

  const concurrentName = 'Peserta Uji Revisi Akhir';
  const concurrentPhone = '081234567891';
  await Promise.all([
    request(targetPath, { method: 'PATCH', ...current, body: { nama_lengkap: concurrentName }, status: 200 }),
    request(targetPath, { method: 'PATCH', ...current, body: { no_hp: concurrentPhone }, status: 200 }),
  ]);
  const finalEdit = (await request(targetPath, { ...current, status: 200 })).body.data;
  assert.deepEqual(finalEdit, { ...updated, nama_lengkap: concurrentName, no_hp: concurrentPhone });
  await request(`/api/admin/participants/${formulaFixture.id}`, { method: 'PATCH', ...current, body: { no_hp: '081234567892' }, status: 200 });
  const legacy = (await request(`/api/admin/participants/${formulaFixture.id}`, { ...current, status: 200 })).body.data;
  assert.equal(legacy.nama_lengkap, '=SUM(1,2)');

  const updatedFilter = { search: editedEmail, program_studi: 'Akuntansi' };
  const updatedList = await request(participantPath(updatedFilter), { ...current, status: 200 });
  assert.deepEqual(updatedList.body.data, [finalEdit]);
  assert.equal(updatedList.body.pagination.total, 1);
  const updatedExport = await request(`/api/admin/participants/export?${new URLSearchParams(updatedFilter)}`, { ...current, status: 200 });
  const updatedSheet = await readSheet(Buffer.from(await updatedExport.response.arrayBuffer()), 'Data Pendaftar');
  assert.equal(updatedSheet.length, 2);
  assert.deepEqual(updatedSheet[1].slice(0, 6), [target.id, concurrentName, newNim, editedEmail, concurrentPhone, 'Akuntansi']);
  const updatedDashboard = await request('/api/admin/dashboard', { ...current, status: 200 });
  const [[programCount]] = await pool.execute('SELECT COUNT(*) AS total FROM responden WHERE program_studi = ?', ['Akuntansi']);
  assert.equal(updatedDashboard.body.data.statistics.total, statistics.total);
  assert.equal(updatedDashboard.body.data.programDistribution.find((program) => program.program_studi === 'Akuntansi').count, Number(programCount.total));
  passed('Edit semua biodata, update parsial dan bersamaan, data lama, serta hasil filter, export, dan dashboard.');

  await request('/api/admin/participants/abc', { ...current, status: 400 });
  await request('/api/admin/participants/abc', { method: 'PATCH', ...current, body: updateName, status: 400 });
  await request(`/api/admin/participants/${target.id}`, { method: 'DELETE', cookie: current.cookie, status: 403 });
  await request(`/api/admin/participants/${target.id}`, { method: 'DELETE', ...current, origin: 'http://localhost:5173', status: 403 });
  await request(`/api/admin/participants/${target.id}`, { method: 'DELETE', ...current, status: 200 });
  await request(`/api/admin/participants/${target.id}`, { ...current, status: 404 });
  await request(targetPath, { method: 'PATCH', ...current, body: updateName, status: 404 });
  await request(`/api/admin/participants/${target.id}`, { method: 'DELETE', ...current, status: 404 });
  const refreshed = await request('/api/admin/dashboard', { ...current, status: 200 });
  assert.equal(refreshed.body.data.statistics.total, statistics.total - 1);
  passed('Detail, proteksi CSRF delete, penghapusan satu fixture, dan statistik yang diperbarui.');

  await request('/api/admin/logout', { method: 'POST', ...current, status: 200 });
  await request('/api/admin/me', { ...current, status: 401 });
  const expiring = await login(username);
  const sessionId = decodeURIComponent(expiring.cookie.slice(expiring.cookie.indexOf('=') + 1)).slice(2).split('.')[0];
  await pool.execute('UPDATE admin_sessions SET expires = UNIX_TIMESTAMP() - 10 WHERE session_id = ?', [sessionId]);
  await request('/api/admin/me', { ...expiring, status: 401 });
  passed('Logout membatalkan sesi lama dan sesi kedaluwarsa ditolak.');
} finally {
  try {
    if (fixtureEmails.length) {
      const placeholders = fixtureEmails.map(() => '?').join(',');
      await pool.execute(`DELETE FROM responden WHERE email IN (${placeholders}) AND nim LIKE 'Z99.2099.%'`, fixtureEmails);
    }
    if (adminId) {
      await pool.execute(`DELETE FROM admin_sessions WHERE CASE WHEN JSON_VALID(data) THEN JSON_UNQUOTE(JSON_EXTRACT(data, '$.adminId')) END = ?`, [String(adminId)]);
      await pool.execute('DELETE FROM admins WHERE id = ? AND username = ? AND email = ?', [adminId, username, email]);
    }
    console.log('[CLEANUP] Fixture pengujian dibersihkan berdasarkan email, NIM, dan akun pengujian.');
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await closeAdminSessions?.();
    await pool.end();
  }
}
