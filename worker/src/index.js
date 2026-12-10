// Weighin API on Cloudflare D1.
// Every profile has its own phone number + 6-digit PIN. Signing in with them opens that
// profile's account; an account can also add other profiles, but only by knowing their
// phone + PIN (or by creating them). 5 wrong PINs lock a profile for 15 minutes.
//
// Public
//   POST /api/signup  { first, last, phone, pin, code }  -> { token }   code = family code (PIN secret)
//   POST /api/signin  { phone, pin }                     -> { token }
// Signed in (Authorization: Bearer <token>)
//   GET    /api/me                                -> { phone, self, profiles }
//   POST   /api/signout
//   GET    /api/data                              -> { docs } for every profile on this account
//   POST   /api/profiles { first, last, phone, pin } -> { id }  create a new profile with its own login
//   POST   /api/import   { phone, pin }           -> { id }  add an existing profile to this account
//   PUT    /api/p/:pid/doc/:collection/:id        save a document
//   DELETE /api/p/:pid/doc/:collection/:id        delete a document
//   POST   /api/p/:pid/pin   { old, pin }         change that profile's PIN
//   GET    /api/p/:pid/access                     -> { accounts }  how many accounts can see it
//   POST   /api/p/:pid/revoke-others              remove every other account's access
//   DELETE /api/p/:pid/access                     remove it from this account (not your own profile)
//   DELETE /api/p/:pid                            delete the profile, its login and data for everyone
// Admin (X-Admin: <ADMIN_SECRET>, only if that secret is set)
//   POST   /api/admin/reset-pin  { phone, pin }   set a new PIN for someone who forgot theirs

const COLLECTIONS = new Set(['entries', 'profiles', 'settings', 'steps']);
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const PID_RE = /^p[a-z0-9]{5,31}$/;
const MAX_BODY = 4096, MAX_TRIES = 5, LOCK_MIN = 15, SESSION_DAYS = 180, PBKDF2_ITER = 10000;

function cors(env, req) {
  const allowed = (env.ALLOWED_ORIGIN || '*').split(',').map(s => s.trim());
  const origin = req.headers.get('Origin') || '';
  const allow = allowed.includes('*') ? '*' : allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (body, status, h) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { ...h, ...(body == null ? {} : { 'Content-Type': 'application/json' }) } });

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = n => { const b = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
const newPid = () => 'p' + [...crypto.getRandomValues(new Uint8Array(10))].map(x => (x % 36).toString(36)).join('');
function same(a, b) {
  const x = enc.encode(a || ''), y = enc.encode(b || '');
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function pinHash(pin, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: PBKDF2_ITER }, k, 256));
}
/** Digits only; a 10-digit number is taken as Indian (+91). Returns E.164-ish "+<digits>" or null. */
function normPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '').replace(/^0+/, '');
  const full = d.length === 10 ? '91' + d : d;
  return full.length >= 11 && full.length <= 15 ? '+' + full : null;
}
const validPin = p => typeof p === 'string' && /^\d{6}$/.test(p);
// Phones are stored as an HMAC. Keep HASH_SECRET fixed once people have signed up (changing it breaks every login).
const phoneKey = (env, phone) => hmac(env.HASH_SECRET || 'weighin-phone-v1', phone);

async function newSession(env, account) {
  const token = rand(32), now = Date.now();
  await env.DB.prepare('INSERT INTO sessions (token_hash, account, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(await sha256(token), account, new Date(now).toISOString(), new Date(now + SESSION_DAYS * 864e5).toISOString()).run();
  return token;
}
async function accountOf(env, req) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '');
  if (!m) return null;
  const row = await env.DB.prepare('SELECT account, expires_at FROM sessions WHERE token_hash = ?1').bind(await sha256(m[1])).first();
  if (!row || row.expires_at < new Date().toISOString()) return null;
  return row.account;
}
const hasAccess = async (env, account, pid) =>
  PID_RE.test(pid) && !!(await env.DB.prepare('SELECT 1 FROM account_profiles WHERE account = ?1 AND profile = ?2').bind(account, pid).first());
/** New login + profile. Also writes the profile's name so it shows at once. */
async function createLogin(env, b) {
  const phone = normPhone(b?.phone), first = String(b?.first || '').trim().slice(0, 30), last = String(b?.last || '').trim().slice(0, 30);
  if (!first) return { error: 'bad_name', status: 400 };
  if (!phone) return { error: 'bad_phone', status: 400 };
  if (!validPin(b?.pin)) return { error: 'bad_pin', status: 400 };
  const pk = await phoneKey(env, phone);
  if (await env.DB.prepare('SELECT 1 FROM accounts WHERE phone_hash = ?1').bind(pk).first()) return { error: 'exists', status: 409 };
  const account = 'a' + rand(12).replace(/[-_]/g, 'x'), pid = newPid(), salt = rand(16), now = new Date().toISOString();
  const name = (first + ' ' + last).trim();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO accounts (id, phone_hash, phone_tail, pin_salt, pin_hash, failed, locked_until, created_at, profile, first_name, last_name) VALUES (?1, ?2, ?3, ?4, ?5, 0, NULL, ?6, ?7, ?8, ?9)')
      .bind(account, pk, phone.slice(-4), salt, await pinHash(b.pin, salt), now, pid, first, last),
    env.DB.prepare('INSERT INTO pdocs (profile, collection, id, data, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(pid, 'profiles', pid, JSON.stringify({ name, first, last, plan: 'standard', color: 0, order: 0 }), now),
  ]);
  return { account, pid };
}
/** Phone + PIN check with lockout. Unknown phone and wrong PIN look the same. */
async function checkLogin(env, rawPhone, pin) {
  const phone = normPhone(rawPhone);
  if (!phone || !validPin(pin)) return { error: true, status: 401, body: { error: 'wrong' } };
  const acc = await env.DB.prepare('SELECT id, pin_salt, pin_hash, failed, locked_until FROM accounts WHERE phone_hash = ?1').bind(await phoneKey(env, phone)).first();
  if (!acc) { await pinHash(pin, 'x'); return { error: true, status: 401, body: { error: 'wrong' } } }
  const now = new Date();
  if (acc.locked_until && acc.locked_until > now.toISOString()) return { error: true, status: 429, body: { error: 'locked', until: acc.locked_until } };
  if (!same(await pinHash(pin, acc.pin_salt), acc.pin_hash)) {
    const failed = (acc.failed || 0) + 1, lock = failed >= MAX_TRIES ? new Date(now.getTime() + LOCK_MIN * 6e4).toISOString() : null;
    await env.DB.prepare('UPDATE accounts SET failed = ?1, locked_until = ?2 WHERE id = ?3').bind(lock ? 0 : failed, lock, acc.id).run();
    return lock ? { error: true, status: 429, body: { error: 'locked', until: lock } } : { error: true, status: 401, body: { error: 'wrong', left: MAX_TRIES - failed } };
  }
  await env.DB.prepare('UPDATE accounts SET failed = 0, locked_until = NULL WHERE id = ?1').bind(acc.id).run();
  return { account: acc.id };
}
const body = async req => { const t = await req.text(); if (t.length > MAX_BODY) return null; try { return JSON.parse(t) } catch { return null } };

export default {
  async fetch(req, env) {
    const h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url), parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const route = req.method + ' /' + parts.join('/');
    const DB = env.DB;

    try {
      /* ---------- public ---------- */
      if (route === 'POST /api/signup') {
        if (!env.PIN) return json({ error: 'The family code (PIN secret) is not set on the Worker' }, 500, h);
        const b = await body(req);
        if (!same(String(b?.code || '').trim(), env.PIN)) return json({ error: 'wrong_code' }, 403, h);
        const r = await createLogin(env, b);
        if (r.error) return json({ error: r.error }, r.status, h);
        await DB.prepare('INSERT INTO account_profiles (account, profile, added_at) VALUES (?1, ?2, ?3)').bind(r.account, r.pid, new Date().toISOString()).run();
        return json({ token: await newSession(env, r.account) }, 201, h);
      }

      if (route === 'POST /api/signin') {
        const b = await body(req), r = await checkLogin(env, b?.phone, b?.pin);
        if (r.error) return json(r.body, r.status, h);
        return json({ token: await newSession(env, r.account) }, 200, h);
      }

      if (route === 'POST /api/admin/reset-pin') {
        if (!env.ADMIN_SECRET || !same(req.headers.get('X-Admin'), env.ADMIN_SECRET)) return json({ error: 'not_found' }, 404, h);
        const b = await body(req), phone = normPhone(b?.phone);
        if (!phone || !validPin(b?.pin)) return json({ error: 'bad_input' }, 400, h);
        const acc = await DB.prepare('SELECT id FROM accounts WHERE phone_hash = ?1').bind(await phoneKey(env, phone)).first();
        if (!acc) return json({ error: 'no_such_phone' }, 404, h);
        const salt = rand(16);
        await DB.batch([
          DB.prepare('UPDATE accounts SET pin_salt = ?1, pin_hash = ?2, failed = 0, locked_until = NULL WHERE id = ?3').bind(salt, await pinHash(b.pin, salt), acc.id),
          DB.prepare('DELETE FROM sessions WHERE account = ?1').bind(acc.id),
        ]);
        return json({ ok: true }, 200, h);
      }

      /* ---------- signed in ---------- */
      const account = await accountOf(env, req);
      if (!account) return json({ error: 'signed_out' }, 401, h);

      if (route === 'GET /api/me') {
        const a = await DB.prepare('SELECT phone_tail, profile FROM accounts WHERE id = ?1').bind(account).first();
        if (!a) return json({ error: 'signed_out' }, 401, h);
        const { results } = await DB.prepare('SELECT profile FROM account_profiles WHERE account = ?1 ORDER BY added_at').bind(account).all();
        return json({ phone: '•••• ' + a.phone_tail, self: a.profile, profiles: results.map(r => r.profile) }, 200, h);
      }
      if (route === 'POST /api/signout') {
        const m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '');
        await DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(await sha256(m[1])).run();
        return json(null, 204, h);
      }
      if (route === 'GET /api/data') {
        const { results } = await DB.prepare('SELECT d.collection, d.id, d.data FROM pdocs d JOIN account_profiles ap ON ap.profile = d.profile WHERE ap.account = ?1').bind(account).all();
        return json({ docs: results.map(r => ({ collection: r.collection, id: r.id, data: JSON.parse(r.data) })) }, 200, h);
      }
      if (route === 'POST /api/profiles') {
        const n = await DB.prepare('SELECT COUNT(*) AS n FROM account_profiles WHERE account = ?1').bind(account).first();
        if ((n?.n || 0) >= 12) return json({ error: 'too_many' }, 400, h);
        const r = await createLogin(env, await body(req));
        if (r.error) return json({ error: r.error }, r.status, h);
        const now = new Date().toISOString();
        await DB.batch([
          DB.prepare('INSERT INTO account_profiles (account, profile, added_at) VALUES (?1, ?2, ?3)').bind(r.account, r.pid, now),
          DB.prepare('INSERT OR IGNORE INTO account_profiles (account, profile, added_at) VALUES (?1, ?2, ?3)').bind(account, r.pid, now),
        ]);
        return json({ id: r.pid }, 201, h);
      }
      if (route === 'POST /api/import') {
        const b = await body(req), r = await checkLogin(env, b?.phone, b?.pin);
        if (r.error) return json(r.body, r.status, h);
        const pid = (await DB.prepare('SELECT profile FROM accounts WHERE id = ?1').bind(r.account).first())?.profile;
        if (!pid) return json({ error: 'wrong' }, 401, h);
        await DB.prepare('INSERT OR IGNORE INTO account_profiles (account, profile, added_at) VALUES (?1, ?2, ?3)').bind(account, pid, new Date().toISOString()).run();
        return json({ id: pid }, 200, h);
      }

      /* ---------- one profile (must be linked to this account) ---------- */
      if (parts[0] === 'api' && parts[1] === 'p' && parts.length >= 3) {
        const pid = parts[2];
        if (!(await hasAccess(env, account, pid))) return json({ error: 'no_access' }, 403, h);
        const rest = parts.slice(3).join('/');

        const owner = await DB.prepare('SELECT id, pin_salt, pin_hash FROM accounts WHERE profile = ?1').bind(pid).first();
        if (req.method === 'POST' && rest === 'pin') {
          const b = await body(req);
          if (!owner) return json({ error: 'no_login' }, 400, h);
          if (!validPin(b?.pin) || !validPin(b?.old)) return json({ error: 'bad_pin' }, 400, h);
          if (!same(await pinHash(b.old, owner.pin_salt), owner.pin_hash)) return json({ error: 'wrong' }, 403, h);
          const salt = rand(16), m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '');
          await DB.batch([
            DB.prepare('UPDATE accounts SET pin_salt = ?1, pin_hash = ?2, failed = 0, locked_until = NULL WHERE id = ?3').bind(salt, await pinHash(b.pin, salt), owner.id),
            DB.prepare('DELETE FROM sessions WHERE account = ?1 AND token_hash != ?2').bind(owner.id, await sha256(m[1])),
          ]);
          return json(null, 204, h);
        }
        if (req.method === 'GET' && rest === 'access') {
          const r = await DB.prepare('SELECT COUNT(*) AS n FROM account_profiles WHERE profile = ?1').bind(pid).first();
          return json({ accounts: r?.n || 0 }, 200, h);
        }
        if (req.method === 'POST' && rest === 'revoke-others') {
          await DB.batch([
            DB.prepare('DELETE FROM account_profiles WHERE profile = ?1 AND account != ?2 AND account != ?3').bind(pid, account, owner?.id || ''),
          ]);
          return json(null, 204, h);
        }
        if (req.method === 'DELETE' && rest === 'access') {
          if (owner?.id === account) return json({ error: 'own_profile' }, 400, h);
          await DB.prepare('DELETE FROM account_profiles WHERE profile = ?1 AND account = ?2').bind(pid, account).run();
          const left = await DB.prepare('SELECT COUNT(*) AS n FROM account_profiles WHERE profile = ?1').bind(pid).first();
          if (!left?.n) await DB.batch([DB.prepare('DELETE FROM pdocs WHERE profile = ?1').bind(pid)]);
          return json(null, 204, h);
        }
        if (req.method === 'DELETE' && rest === '') {
          await DB.batch([
            DB.prepare('DELETE FROM pdocs WHERE profile = ?1').bind(pid),
            DB.prepare('DELETE FROM account_profiles WHERE profile = ?1 OR account = ?2').bind(pid, owner?.id || ''),
            DB.prepare('DELETE FROM sessions WHERE account = ?1').bind(owner?.id || ''),
            DB.prepare('DELETE FROM accounts WHERE id = ?1').bind(owner?.id || ''),
          ]);
          return json(null, 204, h);
        }
        if (parts.length === 6 && parts[3] === 'doc') {
          const [, , , , collection, id] = parts;
          // A document belongs to the profile in the URL: its id is the profile id or starts with "<profile>-".
          if (!COLLECTIONS.has(collection) || !ID_RE.test(id) || !(id === pid || id.startsWith(pid + '-'))) return json({ error: 'bad_path' }, 400, h);
          if (req.method === 'PUT') {
            const data = await body(req);
            if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'bad_json' }, 400, h);
            await DB.prepare('INSERT INTO pdocs (profile, collection, id, data, updated_at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(profile, collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
              .bind(pid, collection, id, JSON.stringify(data), new Date().toISOString()).run();
            return json(null, 204, h);
          }
          if (req.method === 'DELETE') {
            await DB.prepare('DELETE FROM pdocs WHERE profile = ?1 AND collection = ?2 AND id = ?3').bind(pid, collection, id).run();
            return json(null, 204, h);
          }
        }
      }
      return json({ error: 'not_found' }, 404, h);
    } catch (e) {
      return json({ error: 'server_error' }, 500, h);
    }
  },
};
