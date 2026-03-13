var { redis } = require('../_redis');

module.exports = async function(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    var items = await redis(['LRANGE', 'txs', '0', '49']);
    var rows  = (items || []).map(function(i) { try { return JSON.parse(i); } catch(e) { return null; } }).filter(Boolean);
    res.json({ rows: rows });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
