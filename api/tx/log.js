var { redis } = require('../_redis');

module.exports = async function(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  var body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  var { handle, wallet, amount, sig, sender } = body;
  if (!handle || !wallet || !amount) return res.status(400).json({ error: 'missing fields' });
  var entry = JSON.stringify({
    handle: handle.replace(/^@/, '').toLowerCase(),
    wallet, amount, sig: sig || null, sender: sender || null,
    ts: Math.floor(Date.now() / 1000)
  });
  try {
    await redis(['LPUSH', 'txs', entry]);
    await redis(['LTRIM', 'txs', '0', '199']); // keep last 200
    res.json({ success: true });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
