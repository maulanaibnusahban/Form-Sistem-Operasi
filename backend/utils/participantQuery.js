import { addDays, isDateKey, jakartaStartUtc } from './dates.js';

export const PARTICIPANT_COLUMNS = 'id, nama_lengkap, nim, email, no_hp, program_studi, created_at';
const SORT_EXPRESSIONS = {
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at IS NULL, created_at ASC, id ASC',
  'name-asc': 'nama_lengkap ASC, id ASC',
  'name-desc': 'nama_lengkap DESC, id DESC',
};
const LIMITS = new Set(['10', '25', '50']);

export function validateParticipantQuery(query, paginate = true) {
  const errors = {};
  const filters = { search: '', programStudi: null, from: '', to: '', sort: 'newest', page: 1, limit: 10 };

  if (query.search !== undefined) {
    if (typeof query.search !== 'string' || query.search.length > 100) errors.search = 'Pencarian maksimal 100 karakter.';
    else filters.search = query.search.trim();
  }
  if (query.program_studi !== undefined) {
    if (typeof query.program_studi !== 'string' || query.program_studi.length > 50) errors.program_studi = 'Program studi tidak valid.';
    else filters.programStudi = query.program_studi;
  }
  for (const field of ['from', 'to']) {
    if (query[field] === undefined || query[field] === '') continue;
    if (!isDateKey(query[field])) errors[field] = 'Gunakan tanggal yang valid dengan format YYYY-MM-DD.';
    else filters[field] = query[field];
  }
  if (filters.from && filters.to && filters.from > filters.to) errors.to = 'Tanggal akhir harus sama atau setelah tanggal awal.';

  if (query.sort !== undefined) {
    if (typeof query.sort !== 'string' || !Object.hasOwn(SORT_EXPRESSIONS, query.sort)) errors.sort = 'Pilihan pengurutan tidak valid.';
    else filters.sort = query.sort;
  }

  if (paginate) {
    if (query.page !== undefined) {
      if (typeof query.page !== 'string' || !/^[1-9]\d*$/.test(query.page) || !Number.isSafeInteger(Number(query.page))) {
        errors.page = 'Halaman harus berupa bilangan bulat positif.';
      } else {
        filters.page = Number(query.page);
      }
    }
    if (query.limit !== undefined) {
      if (!LIMITS.has(query.limit)) errors.limit = 'Jumlah data per halaman harus 10, 25, atau 50.';
      else filters.limit = Number(query.limit);
    }
  }

  return { errors, filters };
}

export function buildParticipantQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.search) {
    const pattern = `%${filters.search.replace(/[!%_]/g, '!$&')}%`;
    conditions.push("(nama_lengkap LIKE ? ESCAPE '!' OR nim LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!')");
    values.push(pattern, pattern, pattern);
  }
  if (filters.programStudi !== null) {
    conditions.push('program_studi = ?');
    values.push(filters.programStudi);
  }
  if (filters.from) {
    conditions.push('created_at >= ?');
    values.push(jakartaStartUtc(filters.from));
  }
  if (filters.to) {
    conditions.push('created_at < ?');
    values.push(jakartaStartUtc(addDays(filters.to, 1)));
  }

  return {
    where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    values,
    orderBy: SORT_EXPRESSIONS[filters.sort],
  };
}

export function participantId(value) {
  const id = Number(value);
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(id) && id <= 2147483647 ? id : null;
}
