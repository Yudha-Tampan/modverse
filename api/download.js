const scraper = require('../lib/an1scraper');
const { handle, setCors } = require('../lib/respond');

module.exports = async (req, res) => {
  const slug = (req.query.slug || '').toString().trim();

  if (!slug) {
    setCors(res);
    res.status(400).json({ success: false, error: 'Query parameter "slug" is required.' });
    return;
  }

  await handle(req, res, () => scraper.getDownloadLink(slug));
};
