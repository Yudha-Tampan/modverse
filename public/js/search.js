/* ==========================================================================
   ModHub — search page logic
   ========================================================================== */
(() => {
  const grid = document.getElementById('grid');
  const paginationEl = document.getElementById('pagination');
  const titleEl = document.getElementById('search-title');
  const subEl = document.getElementById('page-sub');
  const searchInput = document.getElementById('search-input');

  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').trim();
  let currentPage = parseInt(params.get('page'), 10) || 1;

  if (searchInput) searchInput.value = query;

  function updateUrl() {
    const p = new URLSearchParams({ q: query });
    if (currentPage > 1) p.set('page', currentPage);
    window.history.replaceState({}, '', `${window.location.pathname}?${p.toString()}`);
  }

  async function load() {
    if (!query) {
      titleEl.textContent = 'Pencarian';
      subEl.textContent = 'Masukkan kata kunci untuk mulai mencari.';
      UI.renderEmpty(grid, 'Belum ada kata kunci', 'Gunakan kolom pencarian di atas untuk menemukan game, mod, atau aplikasi.');
      return;
    }

    titleEl.innerHTML = `Hasil untuk “<span class="text-accent">${UI.escapeHtml(query)}</span>”`;
    document.title = `Cari: ${query} — ModHub`;
    UI.skeletonGrid(grid, 12);

    try {
      const data = await Api.search(query, currentPage);
      subEl.textContent = `${data.items.length ? 'Ditemukan hasil yang cocok' : 'Tidak ditemukan hasil'} · halaman ${data.currentPage} dari ${data.totalPages}`;
      UI.renderGrid(grid, data.items);
      UI.renderPagination(paginationEl, data.currentPage, data.totalPages, (p) => {
        currentPage = p;
        updateUrl();
        load();
      });
    } catch (err) {
      subEl.textContent = '';
      UI.renderError(grid, err.message, load);
    }
  }

  load();
})();
