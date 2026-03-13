// Upstash Redis REST helper — no SDK, just fetch
async function redis(cmd) {
  var url   = process.env.UPSTASH_REDIS_REST_URL;
  var token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Redis env vars not set');
  var r = await fetch(url + '/' + cmd.map(encodeURIComponent).join('/'), {
    method: 'GET',
    headers: { Authorization: 'Bearer ' + token }
  });
  var j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function redisPOST(commands) {
  var url   = process.env.UPSTASH_REDIS_REST_URL;
  var token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Redis env vars not set');
  var r = await fetch(url + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands)
  });
  return r.json();
}

module.exports = { redis, redisPOST };
