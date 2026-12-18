import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import rateLimit from 'express-rate-limit';
import { pool } from '../../db.js';
import { validateLogin } from '../../utils/adminValidators.js';
import { DUMMY_PASSWORD_HASH, verifyPassword } from '../../utils/password.js';
import { asyncHandler } from '../../utils/http.js';

export function createAuthRouter(security) {
  const router = Router();
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' },
  });

  router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
    if (!req.is('application/json')) {
      return res.status(415).json({ success: false, message: 'Gunakan payload JSON.' });
    }
    if (security.config.cookie.secure && !req.secure) {
      return res.status(503).json({ success: false, message: 'Koneksi HTTPS admin belum tersedia.' });
    }

    const { errors, identifier, password } = validateLogin(req.body);
    if (Object.keys(errors).length) {
      return res.status(422).json({ success: false, message: 'Validasi gagal.', errors });
    }

    const column = identifier.includes('@') ? 'email' : 'username';
    const [rows] = await pool.execute(
      `SELECT id, name, username, email, password_hash FROM admins WHERE ${column} = ? LIMIT 1`,
      [identifier],
    );
    const admin = rows[0];
    const valid = await verifyPassword(password, admin?.password_hash || DUMMY_PASSWORD_HASH);
    if (!admin || !valid) {
      return res.status(401).json({ success: false, message: 'Username, email, atau password tidak sesuai.' });
    }

    await promisify(req.session.regenerate).call(req.session);
    req.session.adminId = admin.id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    req.session.expiresAt = Date.now() + security.config.ttlMs;
    await promisify(req.session.save).call(req.session);

    const profile = { id: admin.id, name: admin.name, username: admin.username, email: admin.email };
    return res.json({
      success: true,
      message: 'Login berhasil.',
      data: { admin: profile, csrfToken: req.session.csrfToken },
    });
  }));

  router.get('/me', security.requireAdmin, (req, res) => {
    res.json({ success: true, data: { admin: req.admin, csrfToken: req.session.csrfToken } });
  });

  router.post('/logout', security.requireAdmin, security.requireCsrf, asyncHandler(async (req, res) => {
    await promisify(req.session.destroy).call(req.session);
    security.clearCookie(res);
    res.json({ success: true, message: 'Anda berhasil keluar.' });
  }));

  return router;
}
