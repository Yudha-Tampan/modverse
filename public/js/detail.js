/* ==========================================================================
   ModHub — detail page logic
   ========================================================================== */
(() => {
  const root = document.getElementById('detail-root');
  const backLink = document.getElementById('back-link');
  const similarSection = document.getElementById('similar-section');
  const similarGrid = document.getElementById('similar-grid');

  const modal = document.getElementById('download-modal');
  const modalBody = document.getElementById('modal-body');
  const modalClose = document.getElementById('modal-close');

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');

  // Referrer-aware back link
  if (document.referrer && document.referrer.includes(window.location.origin)) {
    backLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.history.back();
    });
  } else {
    backLink.setAttribute('href', '/');
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Waktu tunggu habis. Server sumber mungkin sedang lambat atau memblokir permintaan.')), ms))
    ]);
  }

  // Cache holding the prefetch state for the current item's download link.
  // status: 'pending' | 'ready' | 'error'
  let downloadCache = { status: 'pending', data: null, error: null, promise: null };

  function prefetchDownloadLink(downloadSlug) {
    if (!downloadSlug) {
      downloadCache = { status: 'error', data: null, error: new Error('Tautan unduhan tidak tersedia untuk item ini.'), promise: null };
      return;
    }
    downloadCache.status = 'pending';
    downloadCache.promise = withTimeout(Api.getDownloadLink(downloadSlug), 12000)
      .then((data) => {
        if (!data.downloadUrl) throw new Error('Tautan unduhan tidak ditemukan untuk item ini.');
        downloadCache = { status: 'ready', data, error: null, promise: null };
        return data;
      })
      .catch((err) => {
        downloadCache = { status: 'error', data: null, error: err, promise: null };
        throw err;
      });
  }

  function renderDownloadSuccess(data) {
    modalBody.innerHTML = `
      <p id="modal-title">Tautan unduhan siap ✅</p>
      ${data.size ? `<p class="modal-size">Ukuran berkas: ${UI.escapeHtml(data.size)}</p>` : ''}
      <a class="modal-download-link" href="${UI.escapeHtml(data.downloadUrl)}" target="_blank" rel="noopener noreferrer">
        Unduh sekarang ⬇
      </a>
    `;
  }

  function renderDownloadError(message, downloadSlug) {
    modalBody.innerHTML = `
      <p id="modal-title" class="modal-error">Gagal menyiapkan unduhan</p>
      <p class="modal-size">${UI.escapeHtml(message)}</p>
      <button class="modal-download-link" id="modal-retry" style="border:none;">Coba lagi</button>
    `;
    const retryBtn = document.getElementById('modal-retry');
    if (retryBtn) retryBtn.addEventListener('click', () => {
      prefetchDownloadLink(downloadSlug);
      openDownloadModal(downloadSlug);
    });
  }

  async function openDownloadModal(downloadSlug) {
    if (!downloadSlug) {
      UI.toast('Tautan unduhan tidak tersedia untuk item ini.', 'error');
      return;
    }
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    // Prefetch already finished successfully → show the link instantly, no spinner at all.
    if (downloadCache.status === 'ready') {
      renderDownloadSuccess(downloadCache.data);
      return;
    }

    // Prefetch already failed → show the error instantly with a retry option.
    if (downloadCache.status === 'error') {
      renderDownloadError(downloadCache.error.message, downloadSlug);
      return;
    }

    // Prefetch still in flight (slow connection) → only now show a brief spinner,
    // since there is genuinely nothing to display yet.
    modalBody.innerHTML = `
      <div class="modal-spinner"></div>
      <p id="modal-title">Menyiapkan tautan unduhan…</p>
    `;
    try {
      const data = await downloadCache.promise;
      renderDownloadSuccess(data);
    } catch (err) {
      renderDownloadError(err.message, downloadSlug);
    }
  }

  function renderDetail(item) {
    document.getElementById('page-title').textContent = `${item.title || 'Detail'} — ModHub`;

    const ratingNum = item.rating ? parseFloat(item.rating) : 0;
    const isMod = /mod/i.test(item.slug || '') || /mod/i.test(item.title || '');

    root.classList.remove('detail-loading');
    root.innerHTML = `
      <div class="detail-hero">
        <div class="detail-thumb">
          ${item.image ? `<img src="${UI.escapeHtml(item.image)}" alt="${UI.escapeHtml(item.title)}">` : `<div class="thumb-fallback">📦</div>`}
        </div>
        <div class="detail-info">
          <div class="detail-badges">
            ${isMod ? `<span class="badge badge-mod" style="position:static;">MOD</span>` : ''}
            ${ratingNum > 0 ? `<span class="badge-rating" style="position:static;">★ ${ratingNum.toFixed(1)}${item.ratingCount ? ` (${UI.escapeHtml(item.ratingCount)})` : ''}</span>` : ''}
          </div>
          <h1 class="detail-title">${UI.escapeHtml(item.title || 'Tanpa judul')}</h1>
          <p class="detail-dev">${item.developer ? 'Oleh ' + UI.escapeHtml(item.developer) : ''}</p>

          <div class="spec-grid">
            <div class="spec-cell">
              <div class="spec-label">Sistem</div>
              <div class="spec-value">${UI.escapeHtml(item.os || 'Android')}</div>
            </div>
            <div class="spec-cell">
              <div class="spec-label">Versi</div>
              <div class="spec-value">${UI.escapeHtml(item.version || '—')}</div>
            </div>
            <div class="spec-cell">
              <div class="spec-label">Ukuran</div>
              <div class="spec-value">${UI.escapeHtml(item.size || '—')}</div>
            </div>
          </div>

          <button class="download-btn" id="download-btn">
            ⬇ Unduh sekarang
          </button>
        </div>
      </div>

      ${item.screenshots && item.screenshots.length ? `
        <div class="detail-body">
          <h3>Tangkapan layar</h3>
          <div class="screens-scroll">
            ${item.screenshots.map(s => `<img src="${UI.escapeHtml(s)}" alt="Tangkapan layar ${UI.escapeHtml(item.title || '')}" loading="lazy">`).join('')}
          </div>
        </div>` : ''}

      ${item.descriptionHtml ? `
        <div class="detail-body">
          <h3>Deskripsi</h3>
          <div class="description-html">${item.descriptionHtml}</div>
        </div>` : ''}
    `;

    const downloadBtn = document.getElementById('download-btn');
    downloadBtn.addEventListener('click', () => openDownloadModal(item.downloadSlug));

    // Fetch the real download link in the background right away, so by the time
    // the user taps the button, it's usually already sitting in the cache.
    prefetchDownloadLink(item.downloadSlug);

    if (item.similarGames && item.similarGames.length) {
      similarSection.hidden = false;
      UI.renderGrid(similarGrid, item.similarGames);
    }
  }

  async function load() {
    if (!slug) {
      root.classList.remove('detail-loading');
      UI.renderError(root, 'Item tidak ditemukan — parameter slug hilang dari URL.', () => window.location.href = '/');
      return;
    }
    try {
      const item = await Api.getDetail(slug);
      if (!item || !item.title) {
        UI.renderError(root, 'Item tidak ditemukan atau sudah dihapus.', load);
        return;
      }
      renderDetail(item);
    } catch (err) {
      root.classList.remove('detail-loading');
      UI.renderError(root, err.message, load);
    }
  }

  load();
})();
