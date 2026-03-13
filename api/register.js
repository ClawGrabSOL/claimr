var { redisPOST } = require('./_redis');

module.exports = async function(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  var body   = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  var handle = (body.handle || '').replace(/^@/, '').toLowerCase().trim();
  var wallet  = (body.wallet  || '').trim();
  var network = (body.network || 'mainnet').trim();

  if (!handle || !wallet) return res.status(400).json({ error: 'handle and wallet required' });
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet))
    return res.status(400).json({ error: 'Invalid Solana wallet address' });

  try {
    var existing = await require('./_redis').redis(['GET', 'reg:' + handle]);
    var created  = existing ? JSON.parse(existing).created : Math.floor(Date.now() / 1000);
    var data     = JSON.stringify({ handle, wallet, network, created });

    await redisPOST([
      ['SET', 'reg:' + handle, data],
      ['SADD', 'reg_keys', handle]
    ]);

    res.json({ success: true, updated: !!existing, handle, wallet });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
};
