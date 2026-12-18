import { Router } from 'express';
import writeExcelFile from 'write-excel-file/node';
import { pool, readSnapshot } from '../../db.js';
import { formatJakartaDateTime, jakartaDateKey } from '../../utils/dates.js';
import { asyncHandler } from '../../utils/http.js';
import { PARTICIPANT_COLUMNS, buildParticipantQuery, participantId, validateParticipantQuery } from '../../utils/participantQuery.js';

function invalidQuery(res, errors) {
  return res.status(400).json({ success: false, message: 'Parameter pencarian atau filter tidak valid.', errors });
}

export function createParticipantsRouter(requireCsrf) {
  const router = Router();

  router.get('/', asyncHandler(async (req, res) => {
    const { filters, errors } = validateParticipantQuery(req.query);
    if (Object.keys(errors).length) return invalidQuery(res, errors);

    const { where, values, orderBy } = buildParticipantQuery(filters);
    const result = await readSnapshot(async (connection) => {
      const [[count]] = await connection.execute(`SELECT COUNT(*) AS total FROM responden ${where}`, values);
      const total = Number(count.total);
      const totalPages = Math.max(1, Math.ceil(total / filters.limit));
      const page = Math.min(filters.page, totalPages);
      const offset = (page - 1) * filters.limit;
      const [data] = await connection.execute(`
        SELECT ${PARTICIPANT_COLUMNS} FROM responden ${where}
        ORDER BY ${orderBy} LIMIT ? OFFSET ?
      `, [...values, filters.limit, offset]);

      return { data, pagination: { total, totalPages, page, limit: filters.limit } };
    });

    return res.json({ success: true, ...result });
  }));

  router.get('/program-studi', asyncHandler(async (req, res) => {
    const [rows] = await pool.execute('SELECT DISTINCT program_studi FROM responden ORDER BY program_studi ASC');
    res.json({ success: true, data: rows.map((row) => row.program_studi) });
  }));

  router.get('/export', asyncHandler(async (req, res) => {
    const { filters, errors } = validateParticipantQuery(req.query, false);
    if (Object.keys(errors).length) return invalidQuery(res, errors);

    const { where, values, orderBy } = buildParticipantQuery(filters);
    const [rows] = await pool.execute(`
      SELECT ${PARTICIPANT_COLUMNS} FROM responden ${where} ORDER BY ${orderBy}
    `, values);

    const labels = ['ID Pendaftaran', 'Nama Lengkap', 'NIM', 'Email', 'Nomor HP', 'Program Studi', 'Waktu Pendaftaran (WIB)'];
    const widths = [18, 34, 20, 38, 20, 32, 28];
    const header = labels.map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#FFE500', height: 22 }));
    // Tipe string eksplisit menjaga angka nol di awal dan nilai yang menyerupai formula.
    const textCell = (value) => ({ value: String(value ?? ''), type: String });
    const sheetData = [header, ...rows.map((row) => [
      row.id,
      textCell(row.nama_lengkap),
      textCell(row.nim),
      textCell(row.email),
      textCell(row.no_hp),
      textCell(row.program_studi),
      textCell(formatJakartaDateTime(row.created_at)),
    ])];

    const buffer = await writeExcelFile(sheetData, {
      sheet: 'Data Pendaftar',
      stickyRowsCount: 1,
      columns: widths.map((width) => ({ width })),
    }).toBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.attachment(`pendaftar-${jakartaDateKey()}.xlsx`);
    return res.send(buffer);
  }));

  router.get('/:id', asyncHandler(async (req, res) => {
    const id = participantId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID pendaftaran tidak valid.' });

    const [rows] = await pool.execute(`SELECT ${PARTICIPANT_COLUMNS} FROM responden WHERE id = ?`, [id]);
    if (!rows[0]) return res.status(404).json({ success: false, message: 'Data pendaftar tidak ditemukan.' });

    return res.json({ success: true, data: rows[0] });
  }));

  router.delete('/:id', requireCsrf, asyncHandler(async (req, res) => {
    const id = participantId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'ID pendaftaran tidak valid.' });

    const [result] = await pool.execute('DELETE FROM responden WHERE id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Data pendaftar tidak ditemukan.' });

    return res.json({ success: true, message: 'Data pendaftar berhasil dihapus.' });
  }));

  return router;
}
