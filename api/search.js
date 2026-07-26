const scraper = require('../lib/an1scraper');
const { handle, setCors } = require('../lib/respond');

module.exports = async (req, res) => {
  const query = (req.query.q || '').toString().trim();
  const page = parseInt(req.query.page, 10) || 1;

  if (!query) {
    setCors(res);
    res.status(400).json({ success: false, error: 'Query parameter "q" is required.' });
    return;
  }

  await handle(req, res, () => scraper.search(query, page));
};
