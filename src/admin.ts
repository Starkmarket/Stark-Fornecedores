import { checkPassword } from './auth.ts';
import { hit } from './security.ts';
import { PLANS, cycleMs, cycleOf, planById } from './plans.ts';
import type { Env } from './ml.ts';

/**
 * Painel admin. Três segredos (wrangler secret) liberam o acesso; sem eles tudo aqui responde 404:
 *   ADMIN_EMAIL        e-mail do administrador
 *   ADMIN_PASS_HASH    "salt:hash" (PBKDF2), gerado por scripts/admin-setup.mjs
 *   ADMIN_TOTP_SECRET  segredo do app autenticador (base32)
 * Opcional: ADMIN_IPS (lista de IPs separados por vírgula). Se definido, só esses IPs enxergam o admin.
 */
export type AdminEnv = Env & { ADMIN_EMAIL?: string; ADMIN_PASS_HASH?: string; ADMIN_TOTP_SECRET?: string; ADMIN_IPS?: string };

const COOKIE = '__Host-sd_admin';
const IDLE_MS = 30 * 60_000;
const MAX_MS = 8 * 3600_000;
const GRACE = 3 * 86_400_000;
const enc = new TextEncoder();

const NOT_FOUND = () => new Response(JSON.stringify({ error: 'rota não encontrada' }), { status: 404, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const json = (o: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer)).map((x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const timingEq = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clientIp = (req: Request) => req.headers.get('cf-connecting-ip') ?? 'unknown';
const cookieOf = (req: Request, name: string) => req.headers.get('cookie')?.split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === name)?.[1];

export const adminEnabled = (env: AdminEnv) => Boolean(env.ADMIN_EMAIL && env.ADMIN_PASS_HASH && env.ADMIN_TOTP_SECRET);
function ipAllowed(req: Request, env: AdminEnv) {
  const list = (env.ADMIN_IPS ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!list.length) return true;
  const ip = clientIp(req);
  return list.includes(ip) || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(req.url).hostname);
}

/* ---------- TOTP (RFC 6238, SHA-1, 30 s, 6 dígitos) ---------- */
function base32(s: string): Uint8Array {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = 0, val = 0; const out: number[] = [];
  for (const ch of s.toUpperCase().replace(/[\s=-]/g, '')) { const i = A.indexOf(ch); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
async function hotp(secret: Uint8Array, counter: number) {
  const msg = new Uint8Array(8); new DataView(msg.buffer).setUint32(4, counter >>> 0); new DataView(msg.buffer).setUint32(0, Math.floor(counter / 2 ** 32));
  const k = await crypto.subtle.importKey('raw', secret as Uint8Array<ArrayBuffer>, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg)); const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}
/** Retorna o contador aceito (para barrar reuso) ou null. */
export async function totpMatch(secretB32: string, code: string, now = Date.now()): Promise<number | null> {
  if (!/^\d{6}$/.test(code)) return null;
  const sec = base32(secretB32); if (!sec.length) return null; const c = Math.floor(now / 30_000);
  let found: number | null = null;
  for (const d of [-1, 0, 1]) if (timingEq(await hotp(sec, c + d), code)) found = c + d; // percorre sempre as 3 janelas
  return found;
}

/* ---------- configurações, banimento e manutenção ---------- */
let mCache: { at: number; on: boolean; msg: string } = { at: 0, on: false, msg: '' };
export async function maintenance(env: Env): Promise<{ on: boolean; msg: string }> {
  if (Date.now() - mCache.at < 15_000) return mCache;
  try {
    const rows = (await env.DB.prepare("SELECT k,v FROM platform_settings WHERE k IN ('maintenance','maintenance_msg')").all()).results as { k: string; v: string }[];
    const m = Object.fromEntries(rows.map((r) => [r.k, r.v]));
    mCache = { at: Date.now(), on: m.maintenance === '1', msg: m.maintenance_msg ?? '' };
  } catch { mCache = { at: Date.now(), on: false, msg: '' }; } // migração ausente: nunca derruba o site
  return mCache;
}
export async function isBanned(env: Env, accountId: string): Promise<boolean> {
  try { return (await env.DB.prepare('SELECT banned b FROM accounts WHERE id=?').bind(accountId).first<{ b: number }>())?.b === 1; } catch { return false; }
}
export async function isBannedEmail(env: Env, email: string): Promise<boolean> {
  try { return (await env.DB.prepare('SELECT banned b FROM accounts WHERE email=?').bind(email).first<{ b: number }>())?.b === 1; } catch { return false; }
}
async function setSetting(env: Env, k: string, v: string) {
  await env.DB.prepare('INSERT INTO platform_settings (k,v,updated_at) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated_at=excluded.updated_at').bind(k, v, Date.now()).run();
  mCache.at = 0;
}
async function audit(env: Env, req: Request, action: string, target: string | null, detail: unknown) {
  try { await env.DB.prepare('INSERT INTO admin_audit (id,at,action,target,detail,ip) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(), Date.now(), action, target, JSON.stringify(detail ?? {}).slice(0, 1500), clientIp(req)).run(); } catch { /* auditoria nunca bloqueia */ }
}

/* ---------- sessão do admin ---------- */
type Sess = { id: string; csrf: string };
async function startSession(env: Env, req: Request) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32))), csrf = hex(crypto.getRandomValues(new Uint8Array(16))), now = Date.now();
  await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at<? OR last_seen<?').bind(now, now - IDLE_MS).run();
  await env.DB.prepare('INSERT INTO admin_sessions (id,csrf,ua_hash,ip,created_at,last_seen,expires_at) VALUES (?,?,?,?,?,?,?)')
    .bind(await sha256(token), csrf, await sha256(req.headers.get('user-agent') ?? ''), clientIp(req), now, now, now + MAX_MS).run();
  return { token, csrf };
}
async function readSession(env: Env, req: Request): Promise<Sess | null> {
  const t = cookieOf(req, COOKIE); if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  try {
    const id = await sha256(t), now = Date.now();
    const s = await env.DB.prepare('SELECT id,csrf,ua_hash,last_seen,expires_at FROM admin_sessions WHERE id=?').bind(id).first<{ id: string; csrf: string; ua_hash: string; last_seen: number; expires_at: number }>();
    if (!s) return null;
    if (s.expires_at < now || now - s.last_seen > IDLE_MS || !timingEq(s.ua_hash, await sha256(req.headers.get('user-agent') ?? ''))) { await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(id).run(); return null; }
    await env.DB.prepare('UPDATE admin_sessions SET last_seen=? WHERE id=?').bind(now, id).run();
    return { id, csrf: s.csrf };
  } catch { return null; }
}
const cookieSet = (token: string) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${MAX_MS / 1000}`;
const cookieClear = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/* ---------- utilitários ---------- */
const maskDoc = (d: string) => (d && d.length >= 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : '');
const like = (s: string) => `%${s.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
const activeSql = `(s.status='active' AND s.paid_until IS NOT NULL AND s.paid_until + ${GRACE} > ?)`;
const priceMonthly = (plan: string, cycle: string) => { const p = planById(plan); if (!p) return 0; return cycle === 'year' ? Math.round((p.annual_price_cents ?? p.price_cents * 6) / 12) : p.price_cents; };
async function many<T>(env: Env, sql: string, ...b: unknown[]): Promise<T[]> { return (await env.DB.prepare(sql).bind(...b).all()).results as T[]; }
async function one<T>(env: Env, sql: string, ...b: unknown[]): Promise<T | null> { return env.DB.prepare(sql).bind(...b).first<T>(); }

/* ---------- API ---------- */
export async function adminApi(req: Request, env: AdminEnv, p: string): Promise<Response | null> {
  if (!p.startsWith('/api/admin/')) return null;
  if (!adminEnabled(env) || !ipAllowed(req, env)) return NOT_FOUND();
  const ip = clientIp(req), route = p.slice('/api/admin'.length), m = req.method;

  if (route === '/login' && m === 'POST') {
    if (!(await hit(env, `adm:ip:${ip}`, 6, 900)) || !(await hit(env, 'adm:all', 30, 3600))) return json({ error: 'Muitas tentativas. Aguarde.' }, 429, { 'retry-after': '900' });
    const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const email = String(b.email ?? '').trim().toLowerCase().slice(0, 160), pass = String(b.password ?? '').slice(0, 256), code = String(b.code ?? '').replace(/\s/g, '');
    const [salt, hash] = String(env.ADMIN_PASS_HASH).split(':');
    const emailOk = timingEq(email, String(env.ADMIN_EMAIL).trim().toLowerCase());
    const passOk = Boolean(salt && hash) && (await checkPassword(pass, salt, hash));
    const step = await totpMatch(String(env.ADMIN_TOTP_SECRET), code);
    const last = Number((await one<{ v: string }>(env, "SELECT v FROM platform_settings WHERE k='admin_totp_last'").catch(() => null))?.v ?? 0);
    if (!(emailOk && passOk && step !== null && step > last)) {
      await audit(env, req, 'login_failed', null, { email: email.slice(0, 60) });
      await sleep(500 + Math.random() * 500);
      return json({ error: 'Credenciais inválidas' }, 401);
    }
    await setSetting(env, 'admin_totp_last', String(step));
    const s = await startSession(env, req);
    await audit(env, req, 'login', null, {});
    return json({ ok: true, csrf: s.csrf }, 200, { 'set-cookie': cookieSet(s.token) });
  }

  const sess = await readSession(env, req);
  if (!sess) return route === '/session' ? json({ auth: false }) : NOT_FOUND();
  if (route === '/session') return json({ auth: true, csrf: sess.csrf, plans: PLANS.map((x) => ({ id: x.id, name: x.name })) });
  if (!(await hit(env, `adm:s:${sess.id.slice(0, 16)}`, 240, 60))) return json({ error: 'Calma, muitas requisições.' }, 429);
  if (!['GET', 'HEAD'].includes(m)) {
    if (!timingEq(req.headers.get('x-csrf-token') ?? '', sess.csrf)) return json({ error: 'Sessão inválida. Recarregue a página.' }, 403);
  }
  const body = async () => ((await req.json().catch(() => ({}))) as Record<string, unknown>);
  const now = Date.now();

  if (route === '/logout' && m === 'POST') { await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(sess.id).run(); await audit(env, req, 'logout', null, {}); return json({ ok: true }, 200, { 'set-cookie': cookieClear }); }
  if (route === '/sessions/revoke-all' && m === 'POST') { await env.DB.prepare('DELETE FROM admin_sessions').run(); await audit(env, req, 'revoke_all_sessions', null, {}); return json({ ok: true }, 200, { 'set-cookie': cookieClear }); }

  if (route === '/stats' && m === 'GET') {
    const total = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM accounts'))?.n ?? 0;
    const d7 = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM accounts WHERE created_at>?', now - 7 * 86_400_000))?.n ?? 0;
    const d30 = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM accounts WHERE created_at>?', now - 30 * 86_400_000))?.n ?? 0;
    const banned = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM accounts WHERE banned=1'))?.n ?? 0;
    let subs: { plan: string; status: string; cycle: string; active: number }[];
    try { subs = await many(env, `SELECT s.plan,s.status,s.cycle,${activeSql} AS active FROM subscriptions s`, now); }
    catch { subs = await many(env, `SELECT s.plan,s.status,'month' AS cycle,${activeSql} AS active FROM subscriptions s`, now); }
    const byPlan: Record<string, number> = {}; let mrr = 0, pending = 0, pastDue = 0;
    for (const s of subs) { if (s.active) { byPlan[s.plan] = (byPlan[s.plan] ?? 0) + 1; mrr += priceMonthly(s.plan, s.cycle); } else if (s.status === 'pending') pending++; else if (s.status === 'past_due' || s.status === 'canceled') pastDue++; }
    const ml = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM ml_connections'))?.n ?? 0;
    const wd = await one<{ n: number; c: number }>(env, "SELECT COALESCE(SUM(amount_cents),0) n, COUNT(*) c FROM referral_withdrawals WHERE status='requested'").catch(() => null);
    const mt = await maintenance(env);
    return json({ total, d7, d30, banned, active: Object.values(byPlan).reduce((a, b) => a + b, 0), byPlan, mrr_cents: mrr, pending, inactive: pastDue, ml, withdrawals: { count: wd?.c ?? 0, cents: wd?.n ?? 0 }, maintenance: mt.on });
  }

  if (route === '/users' && m === 'GET') {
    const u = new URL(req.url), q = (u.searchParams.get('q') ?? '').trim().slice(0, 80), f = u.searchParams.get('f') ?? 'all', page = Math.max(0, Number(u.searchParams.get('page') ?? 0) | 0);
    const where: string[] = [], bind: unknown[] = [];
    if (q) { where.push("(a.name LIKE ? ESCAPE '\\' OR a.email LIKE ? ESCAPE '\\' OR a.phone LIKE ? ESCAPE '\\')"); bind.push(like(q), like(q), like(q)); }
    if (f === 'active') { where.push(activeSql); bind.push(now); }
    else if (f === 'pending') where.push("s.status='pending'");
    else if (f === 'banned') where.push('a.banned=1');
    else if (f === 'nosub') where.push('s.account_id IS NULL');
    else if (f === 'expired') { where.push("s.account_id IS NOT NULL AND NOT " + activeSql + " AND s.status<>'pending'"); bind.push(now); }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const cols = 'a.id,a.name,a.email,a.phone,a.niche,a.created_at,a.banned,s.plan,s.status,s.paid_until';
    const sel = (c: string) => `SELECT ${cols}${c} FROM accounts a LEFT JOIN subscriptions s ON s.account_id=a.id ${w} ORDER BY a.created_at DESC LIMIT 25 OFFSET ?`;
    let rows: Record<string, unknown>[];
    try { rows = await many(env, sel(',s.cycle'), ...bind, page * 25); } catch { rows = await many(env, sel(''), ...bind, page * 25); }
    const n = (await one<{ n: number }>(env, `SELECT COUNT(*) n FROM accounts a LEFT JOIN subscriptions s ON s.account_id=a.id ${w}`, ...bind))?.n ?? 0;
    return json({ items: rows.map((r) => ({ ...r, active: r.status === 'active' && Number(r.paid_until ?? 0) + GRACE > now })), total: n, page });
  }

  const um = route.match(/^\/users\/([a-f0-9-]{36})(?:\/(ban|unban|plan))?$/);
  if (um) {
    const id = um[1], act = um[2];
    const acc = await one<{ id: string; name: string; email: string; phone: string; document: string; niche: string | null; created_at: number; banned: number; ban_reason: string | null; banned_at: number | null }>(env, 'SELECT id,name,email,phone,document,niche,created_at,banned,ban_reason,banned_at FROM accounts WHERE id=?', id);
    if (!acc) return json({ error: 'Usuário não encontrado' }, 404);

    if (!act && m === 'GET') {
      let sub: Record<string, unknown> | null;
      try { sub = await one(env, 'SELECT plan,method,status,paid_until,cycle,updated_at FROM subscriptions WHERE account_id=?', id); }
      catch { sub = await one(env, 'SELECT plan,method,status,paid_until,updated_at FROM subscriptions WHERE account_id=?', id); }
      const ml = await one<{ nickname: string }>(env, 'SELECT nickname FROM ml_connections WHERE account_id=?', id);
      const products = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM catalog WHERE merchant_id=?', id))?.n ?? 0;
      const refs = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM referrals WHERE referrer_id=?', id).catch(() => null))?.n ?? 0;
      const log = await many(env, 'SELECT at,action,detail FROM admin_audit WHERE target=? ORDER BY at DESC LIMIT 15', id);
      return json({ account: { ...acc, document: maskDoc(acc.document) }, subscription: sub ? { ...sub, active: sub.status === 'active' && Number(sub.paid_until ?? 0) + GRACE > now } : null, ml: ml?.nickname ?? null, products, referrals: refs, log });
    }

    if (act === 'ban' && m === 'POST') {
      const reason = String((await body()).reason ?? '').trim().slice(0, 200);
      if (reason.length < 3) return json({ error: 'Informe o motivo do banimento' }, 400);
      await env.DB.prepare('UPDATE accounts SET banned=1, ban_reason=?, banned_at=? WHERE id=?').bind(reason, now, id).run();
      await audit(env, req, 'ban', id, { email: acc.email, reason });
      return json({ ok: true });
    }
    if (act === 'unban' && m === 'POST') {
      await env.DB.prepare('UPDATE accounts SET banned=0, ban_reason=NULL, banned_at=NULL WHERE id=?').bind(id).run();
      await audit(env, req, 'unban', id, { email: acc.email });
      return json({ ok: true });
    }
    if (act === 'plan' && m === 'POST') {
      const b = await body(), plan = String(b.plan ?? ''), cycle = cycleOf(b.cycle);
      if (plan !== 'none' && !planById(plan)) return json({ error: 'Plano inválido' }, 400);
      const days = Math.min(3660, Math.max(1, Math.trunc(Number(b.days) || cycleMs(cycle) / 86_400_000)));
      const before = await one<{ plan: string; status: string; paid_until: number | null }>(env, 'SELECT plan,status,paid_until FROM subscriptions WHERE account_id=?', id);
      const row = plan === 'none' ? { plan: before?.plan ?? 'start', status: 'canceled', until: now } : { plan, status: 'active', until: now + days * 86_400_000 };
      try {
        await env.DB.prepare(`INSERT INTO subscriptions (account_id,plan,method,status,paid_until,updated_at,cycle) VALUES (?,?,'admin',?,?,?,?)
          ON CONFLICT(account_id) DO UPDATE SET plan=excluded.plan, method='admin', status=excluded.status, paid_until=excluded.paid_until, updated_at=excluded.updated_at, cycle=excluded.cycle`).bind(id, row.plan, row.status, row.until, now, cycle).run();
      } catch {
        await env.DB.prepare(`INSERT INTO subscriptions (account_id,plan,method,status,paid_until,updated_at) VALUES (?,?,'admin',?,?,?)
          ON CONFLICT(account_id) DO UPDATE SET plan=excluded.plan, method='admin', status=excluded.status, paid_until=excluded.paid_until, updated_at=excluded.updated_at`).bind(id, row.plan, row.status, row.until, now).run();
      }
      await audit(env, req, 'plan', id, { email: acc.email, before, after: { plan: row.plan, status: row.status, paid_until: row.until, cycle } });
      return json({ ok: true });
    }
    return NOT_FOUND();
  }

  if (route === '/withdrawals' && m === 'GET') {
    const rows = await many(env, "SELECT w.id,w.amount_cents,w.pix_key,w.status,w.created_at,w.paid_at,a.name,a.email FROM referral_withdrawals w LEFT JOIN accounts a ON a.id=w.account_id ORDER BY (w.status='requested') DESC, w.created_at DESC LIMIT 100").catch(() => []);
    return json({ items: rows });
  }
  const wm = route.match(/^\/withdrawals\/([a-f0-9-]{36})\/(pay|reject)$/);
  if (wm && m === 'POST') {
    const w = await one<{ status: string; amount_cents: number }>(env, 'SELECT status,amount_cents FROM referral_withdrawals WHERE id=?', wm[1]);
    if (!w) return json({ error: 'Saque não encontrado' }, 404);
    if (w.status !== 'requested') return json({ error: 'Este saque já foi processado' }, 409);
    if (wm[2] === 'pay') {
      await env.DB.batch([
        env.DB.prepare("UPDATE referral_withdrawals SET status='paid', paid_at=? WHERE id=?").bind(now, wm[1]),
        env.DB.prepare("UPDATE referral_commissions SET status='paid', paid_at=? WHERE withdrawal_id=?").bind(now, wm[1]),
      ]);
    } else {
      await env.DB.batch([
        env.DB.prepare("UPDATE referral_withdrawals SET status='rejected', paid_at=? WHERE id=?").bind(now, wm[1]),
        env.DB.prepare("UPDATE referral_commissions SET status='pending', withdrawal_id=NULL WHERE withdrawal_id=?").bind(wm[1]),
      ]);
    }
    await audit(env, req, `withdrawal_${wm[2]}`, wm[1], { cents: w.amount_cents });
    return json({ ok: true });
  }

  if (route === '/settings' && m === 'GET') { mCache.at = 0; const mt = await maintenance(env); return json({ maintenance: mt.on, message: mt.msg }); }
  if (route === '/settings' && m === 'POST') {
    const b = await body(), on = b.maintenance === true, msg = String(b.message ?? '').trim().slice(0, 200);
    await setSetting(env, 'maintenance', on ? '1' : '0'); await setSetting(env, 'maintenance_msg', msg);
    await audit(env, req, 'maintenance', null, { on, msg });
    return json({ ok: true });
  }

  if (route === '/audit' && m === 'GET') return json({ items: await many(env, 'SELECT at,action,target,detail,ip FROM admin_audit ORDER BY at DESC LIMIT 150') });
  return NOT_FOUND();
}

/* ---------- página /admin/ ---------- */
const PAGE_HEADERS: Record<string, string> = {
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow, noarchive',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
export async function adminPage(req: Request, env: AdminEnv): Promise<Response> {
  const url = new URL(req.url);
  if (!adminEnabled(env) || !ipAllowed(req, env) || !['GET', 'HEAD'].includes(req.method)) return new Response('Not found', { status: 404 });
  if (url.pathname === '/admin') return new Response(null, { status: 302, headers: { location: '/admin/' } });
  const r = await env.ASSETS.fetch(req);
  const h = new Headers(r.headers); for (const [k, v] of Object.entries(PAGE_HEADERS)) h.set(k, v);
  return new Response(r.body, { status: r.status, headers: h });
}
