import { pool } from '../db.js';
import { validateAdminAccount } from './adminValidators.js';
import { hashPassword } from './password.js';

export async function createAdminAccount(input) {
  const { errors, name, username, email, password } = validateAdminAccount(input);
  if (Object.keys(errors).length) {
    throw new Error(Object.values(errors).join('\n'));
  }

  const passwordHash = await hashPassword(password);
  try {
    const [result] = await pool.execute(
      'INSERT INTO admins (name, username, email, password_hash) VALUES (?, ?, ?, ?)',
      [name, username, email, passwordHash],
    );
    return { id: result.insertId, name, username, email };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new Error('Username atau email administrator sudah terdaftar.');
    }
    throw error;
  }
}
