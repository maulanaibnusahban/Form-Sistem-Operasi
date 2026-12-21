const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,49}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_ADMIN_PASSWORD_LENGTH = 8;

function normalizedText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validPasswordLength(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 256;
}

export function validateLogin(body = {}) {
  const identifier = normalizedText(body?.identifier).toLowerCase();
  const password = body?.password;
  const errors = {};

  if (!identifier) {
    errors.identifier = 'Username atau email wajib diisi.';
  } else if (identifier.length > 100) {
    errors.identifier = 'Username atau email maksimal 100 karakter.';
  }

  if (!validPasswordLength(password)) {
    errors.password = 'Masukkan password yang valid (maksimal 256 byte).';
  }

  return { errors, identifier, password };
}

export function validateAdminAccount(input = {}) {
  const name = normalizedText(input.name);
  const username = normalizedText(input.username).toLowerCase();
  const email = normalizedText(input.email).toLowerCase();
  const password = input.password;
  const errors = {};

  if (name.length < 2 || name.length > 100) {
    errors.name = 'Nama administrator harus 2 hingga 100 karakter.';
  }
  if (!USERNAME_PATTERN.test(username)) {
    errors.username = 'Username harus 3 hingga 50 karakter berupa huruf, angka, titik, garis bawah, atau tanda hubung.';
  }
  if (email.length > 100 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Masukkan alamat email yang valid.';
  }
  if (!validPasswordLength(password) || [...password].length < MIN_ADMIN_PASSWORD_LENGTH) {
    errors.password = `Password minimal ${MIN_ADMIN_PASSWORD_LENGTH} karakter dan maksimal 256 byte.`;
  }

  return { errors, name, username, email, password };
}
