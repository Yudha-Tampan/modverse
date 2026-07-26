/* ==========================================================================
   ModHub — API client
   Wrapper tipis di atas fetch() untuk seluruh endpoint serverless.
   ========================================================================== */
const Api = (() => {
  const BASE = '/api';

  async function request(path, params = {}, timeoutMs = 20000) {
    const url = new URL(BASE + path, window.location.origin);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res;
    try {
      res = await fetch(url.toString(), { signal: controller.signal });
    } catch (networkErr) {
      if (networkErr.name === 'AbortError') {
        throw new Error('Server tidak merespons. Coba lagi sebentar lagi.');
      }
      throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      clearTimeout(timer);
    }

    let json;
    try {
      json = await res.json();
    } catch (parseErr) {
      throw new Error('Respons server tidak valid.');
    }

    if (!res.ok || !json.success) {
      throw new Error(json.error || `Gagal memuat data (status ${res.status}).`);
    }
    return json.data;
  }

  return {
    getHome: () => request('/home'),
    getGames: (category = '', page = 1) => request('/games', { category, page }),
    getMods: (page = 1) => request('/mods', { page }),
    getPrograms: (category = '', page = 1) => request('/programs', { category, page }),
    search: (q, page = 1) => request('/search', { q, page }),
    getDetail: (slug) => request('/detail', { slug }),
    getDownloadLink: (slug) => request('/download', { slug }),
  };
})();
