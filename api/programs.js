const scraper = require('../lib/an1scraper');
const { handle } = require('../lib/respond');

module.exports = async (req, res) => {
  const category = (req.query.category || '').toString();
  const page = parseInt(req.query.page, 10) || 1;
  await handle(req, res, () => scraper.getPrograms(category, page));
};
