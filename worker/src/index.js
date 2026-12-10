// Weight loss tracker API: a tiny document store on Cloudflare D1, protected by a PIN.
// Routes (all need the X-PIN header):
//   GET    /api/state                 -> { docs: [{ collection, id, data }] }
//   PUT    /api/doc/:collection/:id   -> save one document (JSON body)
//   DELETE /api/doc/:collection/:id   -> delete one document

const COLLECTIONS = new Set(['entries', 'profiles', 'settings', 'steps']);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_BODY = 4096;

function cors(env, req) {
  const allowed = (env.ALLOWED_ORIGIN || '*').split(',').map(s => s.trim());
  const origin = req.headers.get('Origin') || '';
  const allow = allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-PIN',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function json(body, status, headers) {
  return new Response(body == null ? null : JSON.stringify(body), {
    status,
    headers: { ...headers, ...(body == null ? {} : { 'Content-Type': 'application/json' }) },
  });
}

// Constant-time comparison so the PIN can't be guessed from response timing.
function samePin(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a || ''), y = enc.encode(b || '');
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

export default {
  async fetch(req, env) {
    const h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });

    if (!env.PIN) return json({ error: 'PIN secret is not set on the Worker' }, 500, h);
    if (!samePin(req.headers.get('X-PIN'), env.PIN)) return json({ error: 'wrong pin' }, 401, h);

    const url = new URL(req.url);
    const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);

    try {
      if (req.method === 'GET' && url.pathname === '/api/state') {
        const { results } = await env.DB.prepare('SELECT collection, id, data FROM docs').all();
        return json({ docs: results.map(r => ({ collection: r.collection, id: r.id, data: JSON.parse(r.data) })) }, 200, h);
      }

      if (parts[0] === 'api' && parts[1] === 'doc' && parts.length === 4) {
        const [, , collection, id] = parts;
        if (!COLLECTIONS.has(collection) || !ID_RE.test(id)) return json({ error: 'bad path' }, 400, h);

        if (req.method === 'PUT') {
          const text = await req.text();
          if (text.length > MAX_BODY) return json({ error: 'too large' }, 413, h);
          let data;
          try { data = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400, h); }
          if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'bad json' }, 400, h);
          await env.DB.prepare(
            'INSERT INTO docs (collection, id, data, updated_at) VALUES (?1, ?2, ?3, ?4) ' +
            'ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at'
          ).bind(collection, id, JSON.stringify(data), new Date().toISOString()).run();
          return json(null, 204, h);
        }

        if (req.method === 'DELETE') {
          await env.DB.prepare('DELETE FROM docs WHERE collection = ?1 AND id = ?2').bind(collection, id).run();
          return json(null, 204, h);
        }
      }

      return json({ error: 'not found' }, 404, h);
    } catch (e) {
      return json({ error: 'server error' }, 500, h);
    }
  },
};
