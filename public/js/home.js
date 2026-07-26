/* ==========================================================================
   ModHub — home page logic
   ========================================================================== */
(async () => {
  const latestGrid = document.getElementById('latest-grid');
  const heroStats = document.getElementById('hero-stats');
  const categoriesSection = document.getElementById('categories-section');
  const categoryGrid = document.getElementById('category-grid');

  async function load() {
    UI.skeletonGrid(latestGrid, 12);
    try {
      const data = await Api.getHome();

      const gameCount = (data.latestGames || []).length;
      const catCount = (data.categories || []).length;
      heroStats.innerHTML = `
        <div class="stat-chip"><span class="stat-dot"></span> <strong>${gameCount}</strong>&nbsp;item terbaru</div>
        <div class="stat-chip">📂 <strong>${catCount}</strong>&nbsp;kategori</div>
      `;

      UI.renderGrid(latestGrid, data.latestGames);

      if (data.categories && data.categories.length) {
        categoriesSection.hidden = false;
        categoryGrid.innerHTML = data.categories.slice(0, 18).map(cat => `
          <a class="tag-card" href="/pages/games.html?category=${encodeURIComponent(cat.slug)}">
            <span class="tag-name">${UI.escapeHtml(cat.name)}</span>
            ${cat.count ? `<span class="tag-count">${cat.count}</span>` : ''}
          </a>
        `).join('');
      }
    } catch (err) {
      heroStats.innerHTML = `<div class="stat-chip">⚠️ ${UI.escapeHtml(err.message)}</div>`;
      UI.renderError(latestGrid, err.message, load);
    }
  }

  load();
})();
