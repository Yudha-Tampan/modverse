const cheerio = require('cheerio');

const BASE_URL = 'https://an1.com';
const FETCH_TIMEOUT_MS = 10000;

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  'Referer': BASE_URL + '/'
};

// fetch with a hard timeout so a slow/blocked upstream never hangs the function forever
async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Waktu tunggu ke sumber data habis. Coba lagi.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Helper function to extract list items from a cheerio object
function parseItemList($, selector = '.item_app') {
  const items = [];
  $(selector).each((_, el) => {
    const img = $(el).find('.img img').attr('src');
    const name = $(el).find('.name a span').text().trim();
    const title = $(el).find('.name a').attr('title') || name;
    const href = $(el).find('.name a').attr('href');

    let slug = '';
    if (href) {
      slug = href.replace(BASE_URL, '').replace(/^\//, '').replace(/\/$/, '');
    }

    const developer = $(el).find('.developer').text().trim();
    const isMod = $(el).hasClass('mod') || $(el).find('.mod').length > 0;
    const ratingText = $(el).find('.current-rating').text().trim();

    if (slug) {
      items.push({
        name,
        title,
        slug,
        img,
        developer,
        isMod,
        rating: ratingText || null
      });
    }
  });
  return items;
}

// Helper function to parse pagination
function parsePagination($, currentPage = 1) {
  let maxPage = currentPage;

  const pagesDiv = $('.pages');
  if (pagesDiv.length > 0) {
    pagesDiv.find('a').each((_, aEl) => {
      const txt = $(aEl).text().trim();
      if (txt && !isNaN(txt)) {
        const n = parseInt(txt, 10);
        if (n > maxPage) maxPage = n;
      }
    });
  }

  return {
    currentPage: parseInt(currentPage, 10),
    totalPages: maxPage
  };
}

class An1Scraper {
  // 1. Get Home Page
  async getHome() {
    try {
      const res = await fetchWithTimeout(BASE_URL, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const html = await res.text();
      const $ = cheerio.load(html);

      const latestGames = parseItemList($);

      const categories = [];
      const programCategories = [];

      $('a').each((_, el) => {
        const href = $(el).attr('href') || '';
        const text = $(el).text().trim();

        if (href.includes('/games/') && href !== BASE_URL + '/games/' && href !== '/games/') {
          const match = text.match(/^([\w\s&]+)\s*\((\d+)\)$/i);
          const name = match ? match[1].trim() : text;
          const count = match ? parseInt(match[2], 10) : null;
          const slug = href.replace(BASE_URL, '').replace('/games/', '').replace(/^\//, '').replace(/\/$/, '');

          if (slug && name && !slug.includes('page') && !categories.some(c => c.slug === slug)) {
            categories.push({ name, slug, count });
          }
        } else if (href.includes('/programmy/') && href !== BASE_URL + '/programmy/' && href !== '/programmy/') {
          const match = text.match(/^([\w\s&]+)\s*\((\d+)\)$/i);
          const name = match ? match[1].trim() : text;
          const count = match ? parseInt(match[2], 10) : null;
          const slug = href.replace(BASE_URL, '').replace('/programmy/', '').replace(/^\//, '').replace(/\/$/, '');

          if (slug && name && !slug.includes('page') && !programCategories.some(c => c.slug === slug)) {
            programCategories.push({ name, slug, count });
          }
        }
      });

      return { latestGames, categories, programCategories };
    } catch (err) {
      console.error('Error in getHome:', err);
      throw err;
    }
  }

  // 2. Get Games list (categories / pagination)
  async getGames(category = '', page = 1) {
    try {
      let url = `${BASE_URL}/games/`;
      if (category && category !== 'all') {
        url += `${category}/`;
      }
      if (page > 1) {
        url += `page/${page}/`;
      }

      const res = await fetchWithTimeout(url, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      const items = parseItemList($);
      const pagination = parsePagination($, page);

      return { items, ...pagination };
    } catch (err) {
      console.error(`Error in getGames (category: ${category}, page: ${page}):`, err);
      throw err;
    }
  }

  // 3. Get Tag/Mod games list (pagination)
  async getTagsMods(page = 1) {
    try {
      let url = `${BASE_URL}/tags/mods/`;
      if (page > 1) {
        url += `page/${page}/`;
      }

      const res = await fetchWithTimeout(url, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      const items = parseItemList($);
      const pagination = parsePagination($, page);

      return { items, ...pagination };
    } catch (err) {
      console.error(`Error in getTagsMods (page: ${page}):`, err);
      throw err;
    }
  }

  // 4. Get Programs list (categories / pagination)
  async getPrograms(category = '', page = 1) {
    try {
      let url = `${BASE_URL}/programmy/`;
      if (category && category !== 'all') {
        url += `${category}/`;
      }
      if (page > 1) {
        url += `page/${page}/`;
      }

      const res = await fetchWithTimeout(url, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      const items = parseItemList($);
      const pagination = parsePagination($, page);

      return { items, ...pagination };
    } catch (err) {
      console.error(`Error in getPrograms (category: ${category}, page: ${page}):`, err);
      throw err;
    }
  }

  // 5. Search
  async search(query, page = 1) {
    try {
      let html = '';
      if (page === 1) {
        const url = `${BASE_URL}/?story=${encodeURIComponent(query)}&do=search&subaction=search`;
        const res = await fetchWithTimeout(url, { headers: HEADERS });
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        html = await res.text();
      } else {
        const url = `${BASE_URL}/index.php?do=search`;

        const bodyParams = new URLSearchParams({
          do: 'search',
          subaction: 'search',
          story: query,
          search_start: String(page),
          result_from: String((page - 1) * 10 + 1)
        });

        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: {
            ...HEADERS,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: bodyParams.toString()
        });
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        html = await res.text();
      }

      const $ = cheerio.load(html);
      const items = parseItemList($);

      let maxPage = page;
      const pagesDiv = $('.pages');
      if (pagesDiv.length > 0) {
        pagesDiv.find('a').each((_, aEl) => {
          const onclick = $(aEl).attr('onclick') || '';
          const match = onclick.match(/list_submit\((\d+)\)/);
          if (match) {
            const pageNum = parseInt(match[1], 10);
            if (pageNum > maxPage) maxPage = pageNum;
          } else {
            const textNum = $(aEl).text().trim();
            if (textNum && !isNaN(textNum)) {
              const pageNum = parseInt(textNum, 10);
              if (pageNum > maxPage) maxPage = pageNum;
            }
          }
        });
      }

      return {
        items,
        currentPage: parseInt(page, 10),
        totalPages: maxPage
      };
    } catch (err) {
      console.error(`Error in search (query: ${query}, page: ${page}):`, err);
      throw err;
    }
  }

  // 6. Get Detail Page
  async getDetail(slug) {
    try {
      const url = `${BASE_URL}/${slug}`;
      const res = await fetchWithTimeout(url, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      let title = $('.title.xxlgf').text().trim();
      if (!title) title = $('h1').first().text().trim();

      let image = $('.app_view-first .img img').attr('src');
      if (!image) image = $('meta[property="og:image"]').attr('content') || '';

      const developer = $('.developer span[itemprop="name"]').text().trim() || $('.developer').text().trim();

      let os = 'Android';
      let version = '';
      let size = '';

      const specItems = $('.spec.smf li');
      const specSource = specItems.length ? specItems : $('li'); // fallback: scan all list items

      specSource.each((_, el) => {
        const text = $(el).text().trim();
        if (/android|OS/i.test(text) && /\d/.test(text)) {
          os = text.replace('+', '').trim();
        } else if (text.toLowerCase().includes('version') || $(el).find('span[itemprop="softwareVersion"]').length > 0) {
          version = $(el).find('span[itemprop="softwareVersion"]').text().trim() || text.split(':').slice(1).join(':').trim();
        } else if ($(el).find('span[itemprop="fileSize"]').length > 0 || /\d+(\.\d+)?\s*(Mb|MB|GB|Kb|KB)$/i.test(text)) {
          size = $(el).find('span[itemprop="fileSize"]').text().trim() || text;
        }
      });

      if (!version) {
        version = $('span[itemprop="softwareVersion"]').text().trim() || 'Varies with device';
      }
      if (!size) {
        size = $('span[itemprop="fileSize"]').text().trim() || 'N/A';
      }

      let downloadHref = $('.spec_addon a').attr('href') || '';
      // Fallback: the "download page" link always follows the pattern file_<id>-dw.html
      // even if the surrounding markup/class changes on the source site.
      if (!downloadHref) {
        $('a').each((_, el) => {
          if (downloadHref) return;
          const href = $(el).attr('href') || '';
          if (/file_[\w-]+-dw\.html$/i.test(href)) {
            downloadHref = href;
          }
        });
      }
      const downloadSlug = downloadHref.replace(BASE_URL, '').replace(/^\//, '');

      const descriptionHtml = $('#spoiler').html() || $('.description').html() || '';

      const rating = $('span[itemprop="ratingValue"]').text().trim() || '0';
      const ratingCount = $('span[itemprop="ratingCount"]').text().trim() || '0';

      const screenshots = [];
      $('.app_screens_list a').each((_, el) => {
        const src = $(el).attr('href');
        if (src) {
          screenshots.push(src.startsWith('/') ? BASE_URL + src : src);
        }
      });

      const similarGames = [];
      $('.carousel-apps-out .item_app').each((_, el) => {
        const simImg = $(el).find('.img img').attr('src');
        const simName = $(el).find('.name a span').text().trim();
        const simHref = $(el).find('.name a').attr('href') || '';
        const simSlug = simHref.replace(BASE_URL, '').replace(/^\//, '');
        const simDev = $(el).find('.developer').text().trim();

        if (simSlug && !similarGames.some(g => g.slug === simSlug)) {
          similarGames.push({ name: simName, slug: simSlug, img: simImg, developer: simDev });
        }
      });

      return {
        title,
        slug,
        image,
        developer,
        os,
        version,
        size,
        downloadSlug,
        descriptionHtml,
        rating,
        ratingCount,
        screenshots,
        similarGames
      };
    } catch (err) {
      console.error(`Error in getDetail (slug: ${slug}):`, err);
      throw err;
    }
  }

  // 7. Get Download link page
  async getDownloadLink(dw_slug) {
    try {
      const url = `${BASE_URL}/${dw_slug}`;
      const res = await fetchWithTimeout(url, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      let downloadUrl = '';
      let sizeText = '';

      // Strategy 1 (legacy): an older markup used an element with id="pre_download".
      const legacy = $('#pre_download');
      if (legacy.length && legacy.attr('href')) {
        downloadUrl = legacy.attr('href');
        sizeText = legacy.text().trim();
      }

      // Strategy 2 (current): the real APK link points to files.an1.net / files.an1.com
      // and lives among a few buttons (AN1 Store app, the real APK, "Play on PC").
      // We pick the first link whose href looks like an actual package file, skipping
      // the store-app promo and any external "play on PC" affiliate links.
      if (!downloadUrl) {
        $('a').each((_, el) => {
          if (downloadUrl) return; // already found
          const href = $(el).attr('href') || '';
          const text = $(el).text().trim();

          const looksLikePackage = /\.(apk|xapk|zip|obb)(\?.*)?$/i.test(href);
          const isStoreAppPromo = /an1store\.apk/i.test(href) || /AN1 Store/i.test(text);

          if (looksLikePackage && !isStoreAppPromo) {
            downloadUrl = href;
            sizeText = text;
          }
        });
      }

      // Strategy 3 (fallback): any link whose visible text contains "Download (<size>)"
      if (!downloadUrl) {
        $('a').each((_, el) => {
          if (downloadUrl) return;
          const text = $(el).text().trim();
          const href = $(el).attr('href') || '';
          if (/^download\s*\(/i.test(text) && href) {
            downloadUrl = href;
            sizeText = text;
          }
        });
      }

      const sizeMatch = sizeText.match(/\(([^)]+)\)/);
      const size = sizeMatch ? sizeMatch[1] : '';

      return { downloadUrl, size };
    } catch (err) {
      console.error(`Error in getDownloadLink (dw_slug: ${dw_slug}):`, err);
      throw err;
    }
  }
}

module.exports = new An1Scraper();
