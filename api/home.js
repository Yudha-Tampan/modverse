const scraper = require('../lib/an1scraper');
const { handle } = require('../lib/respond');

module.exports = async (req, res) => {
  await handle(req, res, () => scraper.getHome());
};
