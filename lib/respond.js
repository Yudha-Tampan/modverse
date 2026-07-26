function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

async function handle(req, res, fn) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  try {
    const data = await fn();
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('API Error:', err);
    res.status(500).json({ success: false, error: err.message || 'Internal server error' });
  }
}

module.exports = { handle, setCors };
