import session from 'express-session';
import { pool } from '../db.js';

// Storage adapter for express-session using the application's existing MySQL pool.
export default class AdminSessionStore extends session.Store {
  constructor(ttlMs) {
    super();
    this.ttlMs = ttlMs;
  }

  get(sessionId, callback) {
    pool.execute(
      'SELECT data FROM admin_sessions WHERE session_id = ? AND expires > ?',
      [sessionId, Math.floor(Date.now() / 1000)],
    )
      .then(([rows]) => rows[0] ? JSON.parse(rows[0].data) : null)
      .then((data) => callback(null, data), callback);
  }

  set(sessionId, data, callback) {
    const expiration = Number.isFinite(data.expiresAt) ? data.expiresAt : Date.now() + this.ttlMs;
    const expires = Math.ceil(expiration / 1000);
    pool.execute(`
      INSERT INTO admin_sessions (session_id, expires, data) VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE expires = VALUES(expires), data = VALUES(data)
    `, [sessionId, expires, JSON.stringify(data)])
      .then(() => callback(null), callback);
  }

  destroy(sessionId, callback) {
    pool.execute('DELETE FROM admin_sessions WHERE session_id = ?', [sessionId])
      .then(() => callback(null), callback);
  }

  // The administrator session expires at a fixed time even when used continuously.
  touch(sessionId, data, callback) {
    callback(null);
  }

  clearExpiredSessions() {
    return pool.execute('DELETE FROM admin_sessions WHERE expires <= ?', [Math.floor(Date.now() / 1000)]);
  }
}
