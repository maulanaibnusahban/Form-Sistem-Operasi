import { Router } from 'express';
import cors from 'cors';
import { createAdminSecurity } from '../../middleware/adminAuth.js';
import { createAuthRouter } from './auth.js';
import dashboardRouter from './dashboard.js';
import { createParticipantsRouter } from './participants.js';

export function createAdminRouter() {
  const router = Router();
  let security;

  try {
    security = createAdminSecurity();
  } catch (error) {
    console.warn('[ADMIN] Konfigurasi admin belum siap:', error.message);
    router.use((req, res) => res.status(503).json({ success: false, message: 'Konfigurasi panel admin belum siap.' }));
    return { router, close: async () => {} };
  }

  router.use(security.guardRequest);
  if (security.config.isDev) {
    router.use(cors({
      origin: [...security.config.origins],
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    }));
  }
  router.use(security.sessionMiddleware);
  router.use(createAuthRouter(security));

  // Semua API data admin hanya tersedia dengan sesi administrator yang valid.
  router.use(security.requireAdmin);
  router.use('/dashboard', dashboardRouter);
  router.use('/participants', createParticipantsRouter(security.requireCsrf));

  router.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint admin tidak ditemukan.' }));
  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('[ADMIN API]', error.code || error.name);
    const unavailable = ['ER_NO_SUCH_TABLE', 'ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT'].includes(error.code);
    return res.status(unavailable ? 503 : 500).json({
      success: false,
      message: unavailable ? 'Layanan admin atau database sedang tidak tersedia.' : 'Terjadi kesalahan internal pada server.',
    });
  });

  return { router, close: security.close };
}
