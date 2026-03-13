var { redis } = require('../_redis');

module.exports = async function(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  var handle = (req.query.handle || '').replace(/^@/, '').toLowerCase().trim();
  if (!handle) return res.status(400).json({ error: 'No handle' });
  try {
    var raw = await redis(['GET', 'reg:' + handle]);
    if (!raw) return res.status(404).json({ error: 'Handle not registered' });
    var d = JSON.parse(raw);
    res.json({ handle: d.handle, wallet: d.wallet, network: d.network, registered: d.created });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
