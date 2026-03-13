var { redis } = require('./_redis');

module.exports = async function(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    var keys = await redis(['SMEMBERS', 'reg_keys']);
    if (!keys || !keys.length) return res.json({ total: 0, rows: [] });

    // fetch all in one pipeline
    var { redisPOST } = require('./_redis');
    var cmds = keys.map(function(k) { return ['GET', 'reg:' + k]; });
    var results = await redisPOST(cmds);
    var rows = results
      .map(function(r) { try { return JSON.parse(r.result); } catch(e) { return null; } })
      .filter(Boolean)
      .sort(function(a, b) { return b.created - a.created });

    var q = (req.query.q || '').toLowerCase();
    if (q) rows = rows.filter(function(r) { return r.handle.includes(q); });

    res.json({ total: rows.length, rows: rows });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
