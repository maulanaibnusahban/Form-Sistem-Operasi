import { Router } from 'express';
import { readSnapshot } from '../../db.js';
import { TIME_ZONE, addDays, jakartaDateKey, jakartaStartUtc } from '../../utils/dates.js';
import { asyncHandler } from '../../utils/http.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const today = jakartaDateKey();
  const dates = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
  const start = jakartaStartUtc(dates[0]);
  const end = jakartaStartUtc(addDays(today, 1));

  const data = await readSnapshot(async (connection) => {
    const [programRows] = await connection.execute(`
      SELECT program_studi, COUNT(*) AS count
      FROM responden
      GROUP BY program_studi
      ORDER BY count DESC, program_studi ASC
    `);
    const [trendRows] = await connection.execute(`
      SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+07:00'), '%Y-%m-%d') AS date,
             COUNT(*) AS count
      FROM responden
      WHERE created_at >= ? AND created_at < ?
      GROUP BY date
      ORDER BY date ASC
    `, [start, end]);
    const [recentRegistrations] = await connection.execute(`
      SELECT id, nama_lengkap, nim, program_studi, created_at
      FROM responden
      ORDER BY created_at DESC, id DESC
      LIMIT 5
    `);

    const programDistribution = programRows.map((row) => ({ program_studi: row.program_studi, count: Number(row.count) }));
    const counts = new Map(trendRows.map((row) => [row.date, Number(row.count)]));
    const trend = dates.map((date) => ({ date, count: counts.get(date) || 0 }));

    return {
      statistics: {
        total: programDistribution.reduce((sum, row) => sum + row.count, 0),
        today: trend[trend.length - 1].count,
        lastSevenDays: trend.reduce((sum, row) => sum + row.count, 0),
        programCount: programDistribution.length,
      },
      trend,
      programDistribution,
      recentRegistrations,
      timeZone: TIME_ZONE,
    };
  });

  res.json({ success: true, data });
}));

export default router;
