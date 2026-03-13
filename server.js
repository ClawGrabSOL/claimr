const express  = require('express');
const cors     = require('cors');
const path     = require('path');
const fs       = require('fs');
// Node 22 built-in SQLite — no install needed
const { DatabaseSync } = require('node:sqlite');

// load .env
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach(l => {
    const m = l.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g,'');
  });
}

const PORT = process.env.PORT || 4000;
const app  = express();
const db   = new DatabaseSync(path.join(__dirname, 'registry.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS registry (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    handle  TEXT NOT NULL UNIQUE,
    wallet  TEXT NOT NULL,
    network TEXT NOT NULL DEFAULT 'mainnet',
    created INTEGER NOT NULL DEFAULT (strftime('%s','now'))
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    handle  TEXT NOT NULL,
    wallet  TEXT NOT NULL,
    amount  REAL NOT NULL,
    sig     TEXT,
    sender  TEXT,
    ts      INTEGER NOT NULL DEFAULT (strftime('%s','now'))
  );
`);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── register ──
app.post('/api/register', (req, res) => {
  let { handle, wallet, network } = req.body;
  if (!handle || !wallet) return res.status(400).json({ error: 'handle and wallet required' });
  handle  = handle.replace(/^@/,'').toLowerCase().trim();
  network = network || 'mainnet';
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet))
    return res.status(400).json({ error: 'Invalid Solana wallet address' });
  try {
    const exists = db.prepare('SELECT id FROM registry WHERE handle=?').get(handle);
    if (exists) {
      db.prepare('UPDATE registry SET wallet=?,network=? WHERE handle=?').run(wallet, network, handle);
      return res.json({ success:true, updated:true, handle, wallet });
    }
    db.prepare('INSERT INTO registry (handle,wallet,network) VALUES (?,?,?)').run(handle, wallet, network);
    res.json({ success:true, handle, wallet });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ── lookup ──
app.get('/api/lookup/:handle', (req, res) => {
  const handle = req.params.handle.replace(/^@/,'').toLowerCase().trim();
  const row = db.prepare('SELECT * FROM registry WHERE handle=?').get(handle);
  if (!row) return res.status(404).json({ error: 'Handle not registered' });
  res.json({ handle:row.handle, wallet:row.wallet, network:row.network, registered:row.created });
});

// ── registry ──
app.get('/api/registry', (req, res) => {
  const limit  = Math.min(parseInt(req.query.limit  || 50), 200);
  const offset = parseInt(req.query.offset || 0);
  const q      = req.query.q ? '%' + req.query.q.toLowerCase() + '%' : null;
  const rows   = q
    ? db.prepare('SELECT * FROM registry WHERE handle LIKE ? ORDER BY created DESC LIMIT ? OFFSET ?').all(q, limit, offset)
    : db.prepare('SELECT * FROM registry ORDER BY created DESC LIMIT ? OFFSET ?').all(limit, offset);
  const total  = db.prepare('SELECT COUNT(*) as c FROM registry').get().c;
  res.json({ total, rows });
});

// ── log tx ──
app.post('/api/tx/log', (req, res) => {
  const { handle, wallet, amount, sig, sender } = req.body;
  if (!handle||!wallet||!amount) return res.status(400).json({ error:'missing fields' });
  db.prepare('INSERT INTO transactions (handle,wallet,amount,sig,sender) VALUES (?,?,?,?,?)').run(
    handle.replace(/^@/,'').toLowerCase(), wallet, amount, sig||null, sender||null
  );
  res.json({ success:true });
});

// ── recent txs ──
app.get('/api/tx/recent', (req, res) => {
  const rows = db.prepare('SELECT * FROM transactions ORDER BY ts DESC LIMIT 50').all();
  res.json({ rows });
});

// ── stats ──
app.get('/api/stats', (req, res) => {
  const handles = db.prepare('SELECT COUNT(*) as c FROM registry').get().c;
  const txs     = db.prepare('SELECT COUNT(*) as c FROM transactions').get().c;
  const volume  = db.prepare('SELECT COALESCE(SUM(amount),0) as s FROM transactions').get().s;
  res.json({ handles, txs, volume });
});

app.listen(PORT, () => {
  console.log(`\n  ⚡ Claimr running at http://localhost:${PORT}\n`);
});
