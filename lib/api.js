export async function apiFetch(url, { token, getToken, ...options } = {}) {
  const request = async (currentToken, attempt) => {
    const headers = { ...(options.headers || {}) };
    if (currentToken) headers.Authorization = `Bearer ${currentToken}`;

    const response = await fetch(url, {
      ...options,
      headers,
      cache: 'no-store',
    });

    if (response.status === 401 && getToken && attempt === 0) {
      try {
        const fresh = await getToken();
        if (fresh && fresh !== currentToken) {
          return request(fresh, 1);
        }
      } catch {
        // fall through and treat the 401 as a normal error
      }
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Terjadi kesalahan. Coba lagi.');
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  };

  return request(token, 0);
}
