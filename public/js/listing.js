/* ==========================================================================
   ModHub — listing page logic (games / mods / programs)
   Mode ditentukan dari atribut data-mode pada <script> tag ini.
   ========================================================================== */
(() => {
  const scriptEl = document.currentScript;
  const mode = scriptEl.getAttribute('data-mode'); // 'games' | 'mods' | 'programs'

  const grid = document.getElementById('grid');
  const paginationEl = document.getElementById('pagination');
  const categoryChips = document.getElementById('category-chips');
  const pageSub = document.getElementById('page-sub');

  const params = new URLSearchParams(window.location.search);
  let currentCategory = params.get('category') || '';
  let currentPage = parseInt(params.get('page'), 10) || 1;

  function updateUrl() {
    const p = new URLSearchParams();
    if (currentCategory) p.set('category', currentCategory);
    if (currentPage > 1) p.set('page', currentPage);
    const qs = p.toString();
    const newUrl = window.location.pathname + (qs ? `?${qs}` : '');
    window.history.replaceState({}, '', newUrl);
  }

  async function fetchData() {
    if (mode === 'games') return Api.getGames(currentCategory, currentPage);
    if (mode === 'programs') return Api.getPrograms(currentCategory, currentPage);
    return Api.getMods(currentPage);
  }

  async function loadCategoriesIfNeeded() {
    if (mode !== 'games' && mode !== 'programs') return;
    if (!categoryChips) return;
    try {
      const home = await Api.getHome();
      const list = mode === 'games' ? home.categories : home.programCategories;
      if (!list || !list.length) return;

      const extraChips = list.slice(0, 24).map(cat => `
        <span class="chip ${cat.slug === currentCategory ? 'chip-active' : ''}" data-cat="${UI.escapeHtml(cat.slug)}">
          ${UI.escapeHtml(cat.name)}${cat.count ? ` (${cat.count})` : ''}
        </span>
      `).join('');

      categoryChips.insertAdjacentHTML('beforeend', extraChips);

      categoryChips.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const cat = chip.getAttribute('data-cat') || '';
          if (cat === currentCategory) return;
          currentCategory = cat;
          currentPage = 1;
          categoryChips.querySelectorAll('.chip').forEach(c => c.classList.remove('chip-active'));
          chip.classList.add('chip-active');
          updateUrl();
          load();
        });
      });
    } catch (err) {
      // Non-fatal: categories are a progressive enhancement.
      console.warn('Gagal memuat kategori:', err.message);
    }
  }

  async function load() {
    UI.skeletonGrid(grid, 12);
    paginationEl.innerHTML = '';
    window.scrollTo({ top: grid.offsetTop - 100, behavior: 'smooth' });

    try {
      const data = await fetchData();
      UI.renderGrid(grid, data.items);

      if (pageSub) {
        const label = currentCategory ? `Kategori: ${currentCategory}` : 'Semua item';
        pageSub.textContent = `${label} · halaman ${data.currentPage} dari ${data.totalPages}`;
      }

      UI.renderPagination(grid.parentElement.querySelector('#pagination') || paginationEl, data.currentPage, data.totalPages, (p) => {
        currentPage = p;
        updateUrl();
        load();
      });
    } catch (err) {
      UI.renderError(grid, err.message, load);
    }
  }

  loadCategoriesIfNeeded();
  load();
})();
