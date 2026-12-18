export class ApiError extends Error {
  constructor(message, status = 0, details = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = details.errors || {};
    this.code = details.code;
  }
}

export async function adminRequest(path, { method = 'GET', body, csrfToken, signal, responseType = 'json' } = {}) {
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (csrfToken && !['GET', 'HEAD'].includes(method)) headers.set('X-CSRF-Token', csrfToken);

  let response;
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      signal,
    });
  } catch (error) {
    if (signal?.aborted || error.name === 'AbortError') throw error;
    throw new ApiError('Gagal terhubung ke server. Periksa koneksi dan coba lagi.');
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || 'Terjadi kesalahan pada server. Silakan coba lagi.', response.status, data);
  }

  if (responseType === 'blob') {
    if (!response.headers.get('Content-Type')?.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')) {
      throw new ApiError('Server tidak mengirimkan file Excel yang valid.', response.status);
    }
    const disposition = response.headers.get('Content-Disposition') || '';
    const filename = /filename="?(pendaftar-\d{4}-\d{2}-\d{2}\.xlsx)"?/i.exec(disposition)?.[1];
    return { blob: await response.blob(), filename };
  }

  const data = await response.json().catch(() => null);
  if (!data?.success) throw new ApiError(data?.message || 'Respons server tidak valid.', response.status, data || {});
  return data;
}
