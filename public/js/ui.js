/* ==========================================================================
   ModHub — shared UI helpers
   ========================================================================== */
const UI = (() => {

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message, type = 'info') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.className = 'toast show' + (type === 'error' ? ' error' : '');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.className = 'toast'; }, 3200);
  }

  function itemCardHtml(item) {
    const img = item.img || '';
    const isMod = !!item.isMod;
    const rating = item.rating ? parseFloat(item.rating) : null;
    const title = item.title || item.name || 'Tanpa nama';
    const dev = item.developer || '';

    return `
      <a class="item-card" href="/pages/detail.html?slug=${encodeURIComponent(item.slug)}" data-slug="${escapeHtml(item.slug)}">
        <div class="thumb-wrap">
          ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.closest('.thumb-wrap').innerHTML='<div class=&quot;thumb-fallback&quot;>📦</div>'">` : `<div class="thumb-fallback">📦</div>`}
          ${isMod ? `<span class="badge badge-mod">MOD</span>` : ''}
          ${rating && rating > 0 ? `<span class="badge-rating">★ ${rating.toFixed(1)}</span>` : ''}
        </div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(title)}</div>
          ${dev ? `<div class="card-dev">${escapeHtml(dev)}</div>` : ''}
        </div>
      </a>`;
  }

  function renderGrid(container, items) {
    if (!container) return;
    if (!items || items.length === 0) {
      renderEmpty(container, 'Tidak ada hasil', 'Coba kata kunci atau kategori lain.');
      return;
    }
    container.innerHTML = items.map(itemCardHtml).join('');
  }

  function renderEmpty(container, title, message) {
    if (!container) return;
    container.innerHTML = `
      <div class="state-block">
        <div class="state-icon">🗂️</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
      </div>`;
  }

  function renderError(container, message, onRetry) {
    if (!container) return;
    container.innerHTML = `
      <div class="state-block">
        <div class="state-icon">⚠️</div>
        <h3>Gagal memuat data</h3>
        <p>${escapeHtml(message)}</p>
        <button class="retry-btn" id="retry-btn-${Date.now()}">Coba lagi</button>
      </div>`;
    const btn = container.querySelector('.retry-btn');
    if (btn && onRetry) btn.addEventListener('click', onRetry);
  }

  function renderPagination(container, currentPage, totalPages, onPageClick) {
    if (!container) return;
    if (!totalPages || totalPages <= 1) {
      container.innerHTML = '';
      return;
    }

    const pages = [];
    const add = (p) => { if (!pages.includes(p)) pages.push(p); };

    add(1);
    for (let p = currentPage - 1; p <= currentPage + 1; p++) {
      if (p > 0 && p <= totalPages) add(p);
    }
    add(totalPages);
    pages.sort((a, b) => a - b);

    let html = `<button data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''} aria-label="Halaman sebelumnya">‹</button>`;

    let prev = 0;
    for (const p of pages) {
      if (prev && p - prev > 1) html += `<span class="pg-ellipsis">…</span>`;
      html += `<button data-page="${p}" class="${p === currentPage ? 'active' : ''}">${p}</button>`;
      prev = p;
    }

    html += `<button data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''} aria-label="Halaman berikutnya">›</button>`;

    container.innerHTML = html;
    container.querySelectorAll('button[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.getAttribute('data-page'), 10);
        if (!isNaN(p) && p >= 1 && p <= totalPages && p !== currentPage) {
          onPageClick(p);
        }
      });
    });
  }

  function setupNav() {
    const toggle = document.getElementById('nav-toggle');
    const nav = document.getElementById('main-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
      });
    }

    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q) {
          window.location.href = `/pages/search.html?q=${encodeURIComponent(q)}`;
        }
      });
    }
  }

  function skeletonGrid(container, count = 6) {
    if (!container) return;
    container.innerHTML = `<div class="skeleton-grid">${'<div class="skeleton-card"></div>'.repeat(count)}</div>`;
  }

  document.addEventListener('DOMContentLoaded', setupNav);

  return {
    escapeHtml,
    toast,
    itemCardHtml,
    renderGrid,
    renderEmpty,
    renderError,
    renderPagination,
    skeletonGrid,
  };
})();
