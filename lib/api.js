export async function apiFetch(url, { token, ...options } = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Terjadi kesalahan. Coba lagi.');
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
