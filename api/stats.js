var { redisPOST } = require('./_redis');

module.exports = async function(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    var results = await redisPOST([
      ['SCARD', 'reg_keys'],
      ['LLEN',  'txs'],
      ['LRANGE','txs', '0', '999']
    ]);
    var handles = results[0].result || 0;
    var txs     = results[1].result || 0;
    var items   = results[2].result || [];
    var volume  = items.reduce(function(sum, i) {
      try { return sum + (JSON.parse(i).amount || 0); } catch(e) { return sum; }
    }, 0);
    res.json({ handles: handles, txs: txs, volume: +volume.toFixed(4) });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
