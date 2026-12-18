import { timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import session from 'express-session';
import AdminSessionStore from './adminSessionStore.js';
import { pool } from '../db.js';
import { asyncHandler } from '../utils/http.js';

const COOKIE_NAME = 'semnasti.admin';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function readAdminConfig() {
  const isDev = process.env.NODE_ENV !== 'production';
  const originSetting = process.env.ADMIN_ORIGINS || (isDev ? 'http://localhost:5174,http://127.0.0.1:5174' : '');
  const origins = originSetting.split(',').map((value) => value.trim()).filter(Boolean).map((value) => {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || (value !== url.origin && value !== `${url.origin}/`)) {
      throw new Error('ADMIN_ORIGINS harus berisi origin HTTP/HTTPS yang valid.');
    }
    return url;
  });

  const secret = process.env.ADMIN_SESSION_SECRET || '';
  const ttlMs = Number(process.env.ADMIN_SESSION_TTL_HOURS || 8) * 60 * 60 * 1000;
  if (!origins.length || Buffer.byteLength(secret) < 32 || !Number.isSafeInteger(ttlMs) || ttlMs < 1000) {
    throw new Error('Lengkapi ADMIN_ORIGINS, ADMIN_SESSION_SECRET (minimal 32 byte), dan masa berlaku sesi.');
  }

  const secureSetting = process.env.ADMIN_COOKIE_SECURE;
  if (secureSetting !== undefined && !['true', 'false'].includes(secureSetting)) {
    throw new Error('ADMIN_COOKIE_SECURE harus true atau false.');
  }
  const secure = secureSetting === undefined ? origins.every((url) => url.protocol === 'https:') : secureSetting === 'true';
  if (origins.some((url) => (url.protocol === 'https:') !== secure)) {
    throw new Error('ADMIN_COOKIE_SECURE harus sesuai dengan skema ADMIN_ORIGINS.');
  }

  return {
    isDev,
    origins: new Set(origins.map((url) => url.origin)),
    hosts: new Set(origins.map((url) => url.host.toLowerCase())),
    secret,
    ttlMs,
    cookie: { path: '/api/admin', httpOnly: true, sameSite: 'strict', secure },
  };
}

export function createAdminSecurity() {
  const config = readAdminConfig();
  const store = new AdminSessionStore(config.ttlMs);

  // Tangani kegagalan database saat membersihkan sesi agar API publik tetap berjalan.
  const cleanup = () => store.clearExpiredSessions().catch((error) => {
    console.warn('[ADMIN SESSION] Pembersihan sesi gagal:', error.code || error.name);
  });
  const cleanupTimer = setInterval(cleanup, 15 * 60 * 1000);
  cleanupTimer.unref();

  const sessionMiddleware = session({
    name: COOKIE_NAME,
    secret: config.secret,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: { ...config.cookie, maxAge: config.ttlMs },
  });

  function guardRequest(req, res, next) {
    const origin = req.get('origin');
    const host = req.get('host')?.toLowerCase();
    const backendPort = Number(process.env.PORT) || 3000;
    const directDevelopmentRequest = config.isDev
      && [`localhost:${backendPort}`, `127.0.0.1:${backendPort}`].includes(host);

    if ((!config.hosts.has(host) && !directDevelopmentRequest) || (origin && !config.origins.has(origin))) {
      return res.status(403).json({ success: false, message: 'Origin atau host admin tidak diizinkan.' });
    }
    if (!SAFE_METHODS.has(req.method) && !config.origins.has(origin)) {
      return res.status(403).json({ success: false, message: 'Origin permintaan tidak valid.' });
    }
    return next();
  }

  function clearCookie(res) {
    res.clearCookie(COOKIE_NAME, config.cookie);
  }

  const requireAdmin = asyncHandler(async (req, res, next) => {
    const adminId = req.session?.adminId;
    if (!Number.isSafeInteger(adminId) || adminId <= 0) {
      return res.status(401).json({ success: false, message: 'Silakan login kembali.', code: 'UNAUTHORIZED' });
    }

    const expired = !Number.isFinite(req.session.expiresAt) || req.session.expiresAt <= Date.now();
    let admin;
    if (!expired) {
      const [rows] = await pool.execute('SELECT id, name, username, email FROM admins WHERE id = ? LIMIT 1', [adminId]);
      admin = rows[0];
    }

    if (!admin) {
      await promisify(req.session.destroy).call(req.session);
      clearCookie(res);
      return res.status(401).json({ success: false, message: 'Sesi telah berakhir. Silakan login kembali.', code: 'SESSION_EXPIRED' });
    }

    req.admin = admin;
    return next();
  });

  function requireCsrf(req, res, next) {
    const token = req.get('X-CSRF-Token');
    const expected = req.session?.csrfToken;
    const validFormat = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
    if (!validFormat(token) || !validFormat(expected) || !timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
      return res.status(403).json({ success: false, message: 'Token keamanan tidak valid. Muat ulang halaman.' });
    }
    return next();
  }

  return {
    config,
    guardRequest,
    sessionMiddleware,
    requireAdmin,
    requireCsrf,
    clearCookie,
    close() {
      clearInterval(cleanupTimer);
    },
  };
}
