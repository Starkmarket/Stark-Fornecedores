import { shopeeConfigured } from './shopee.ts';
import { checkPassword, hashPassword } from './auth.ts';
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
type Cfg = { at: number; on: boolean; msg: string; announce: { on: boolean; text: string; kind: string }; signupsOpen: boolean };
let mCache: Cfg = { at: 0, on: false, msg: '', announce: { on: false, text: '', kind: 'info' }, signupsOpen: true };
async function cfg(env: Env): Promise<Cfg> {
  if (Date.now() - mCache.at < 15_000) return mCache;
  try {
    const rows = (await env.DB.prepare("SELECT k,v FROM platform_settings WHERE k IN ('maintenance','maintenance_msg','announce_on','announce_text','announce_kind','signups_closed')").all()).results as { k: string; v: string }[];
    const m = Object.fromEntries(rows.map((r) => [r.k, r.v]));
    mCache = { at: Date.now(), on: m.maintenance === '1', msg: m.maintenance_msg ?? '', announce: { on: m.announce_on === '1' && Boolean(m.announce_text), text: m.announce_text ?? '', kind: m.announce_kind === 'warn' ? 'warn' : 'info' }, signupsOpen: m.signups_closed !== '1' };
  } catch { mCache = { at: Date.now(), on: false, msg: '', announce: { on: false, text: '', kind: 'info' }, signupsOpen: true }; } // migração ausente: nunca derruba o site
  return mCache;
}
export async function maintenance(env: Env): Promise<{ on: boolean; msg: string }> { const c = await cfg(env); return { on: c.on, msg: c.msg }; }
export async function announcement(env: Env): Promise<{ text: string; kind: string } | null> { const a = (await cfg(env)).announce; return a.on ? { text: a.text, kind: a.kind } : null; }
export async function signupsOpen(env: Env): Promise<boolean> { return (await cfg(env)).signupsOpen; }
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
  if (!p.startsWith('/api/stk/')) return null;
  if (!adminEnabled(env) || !ipAllowed(req, env)) return NOT_FOUND();
  const ip = clientIp(req), route = p.slice('/api/stk'.length), m = req.method;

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
    const cnt = async (sql: string) => (await one<{ n: number }>(env, sql).catch(() => null))?.n ?? 0;
    const shopee = await cnt('SELECT COUNT(*) n FROM shopee_connections'), google = await cnt('SELECT COUNT(*) n FROM google_identities'), appAcc = await cnt('SELECT COUNT(DISTINCT account_id) n FROM app_connections');
    const products = await cnt('SELECT COUNT(*) n FROM catalog'), published = await cnt('SELECT COUNT(*) n FROM catalog WHERE published_item_id IS NOT NULL'), external = await cnt("SELECT COUNT(*) n FROM catalog WHERE source_item_id LIKE 'ext:%'");
    const wd = await one<{ n: number; c: number }>(env, "SELECT COALESCE(SUM(amount_cents),0) n, COUNT(*) c FROM referral_withdrawals WHERE status='requested'").catch(() => null);
    const mt = await maintenance(env);
    const DAY = 86_400_000, OFF = 3 * 3600_000, today = Math.floor((now - OFF) / DAY);
    const created = await many<{ created_at: number }>(env, 'SELECT created_at FROM accounts WHERE created_at>?', (today - 29) * DAY + OFF);
    const series = Array.from({ length: 30 }, (_, i) => ({ d: (today - 29 + i) * DAY + OFF, n: 0 }));
    for (const c of created) { const i = Math.floor((c.created_at - OFF) / DAY) - (today - 29); if (i >= 0 && i < 30) series[i].n++; }
    const revByPlan: Record<string, number> = {};
    for (const s of subs) if (s.active) revByPlan[s.plan] = (revByPlan[s.plan] ?? 0) + priceMonthly(s.plan, s.cycle);
    const expiring = await many(env, `SELECT a.id,a.name,a.email,s.plan,s.paid_until FROM subscriptions s JOIN accounts a ON a.id=s.account_id WHERE s.status='active' AND s.paid_until BETWEEN ? AND ? ORDER BY s.paid_until LIMIT 6`, now - GRACE, now + 7 * DAY);
    const recent = await many(env, 'SELECT id,name,email,created_at FROM accounts ORDER BY created_at DESC LIMIT 6');
    const actions = await many(env, "SELECT at,action,target FROM admin_audit WHERE action NOT IN ('login','logout') ORDER BY at DESC LIMIT 6");
    const open = await signupsOpen(env);
    return json({ series, revByPlan, expiring, recent, actions, signups_open: open, total, d7, d30, banned, active: Object.values(byPlan).reduce((a, b) => a + b, 0), byPlan, mrr_cents: mrr, pending, inactive: pastDue, ml, shopee, google, apps: appAcc, products, published, external, withdrawals: { count: wd?.c ?? 0, cents: wd?.n ?? 0 }, maintenance: mt.on });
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

  if (route === '/users/export.csv' && m === 'GET') {
    let rows: Record<string, unknown>[];
    const q = (c: string) => `SELECT a.name,a.email,a.phone,a.niche,a.created_at,a.banned,s.plan,s.status,s.paid_until${c} FROM accounts a LEFT JOIN subscriptions s ON s.account_id=a.id ORDER BY a.created_at DESC LIMIT 20000`;
    try { rows = await many(env, q(',s.cycle')); } catch { rows = await many(env, q('')); }
    const cell = (v: unknown) => { let t = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const dd = (t: unknown) => (t ? new Date(Number(t)).toISOString().slice(0, 10) : '');
    const head = ['nome', 'email', 'telefone', 'nicho', 'plano', 'ciclo', 'status', 'valido_ate', 'cadastro', 'banido'];
    const lines = [head.join(',')].concat(rows.map((r) => [r.name, r.email, r.phone, r.niche, r.plan, r.cycle, r.status, dd(r.paid_until), dd(r.created_at), r.banned ? 'sim' : 'nao'].map(cell).join(',')));
    await audit(env, req, 'export_users', null, { rows: rows.length });
    return new Response('﻿' + lines.join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="stark-usuarios.csv"', 'cache-control': 'no-store' } });
  }

  const um = route.match(/^\/users\/([a-f0-9-]{36})(?:\/(ban|unban|plan|extend|note|profile|reset-password|delete))?$/);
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
      const external = (await one<{ n: number }>(env, "SELECT COUNT(*) n FROM catalog WHERE merchant_id=? AND source_item_id LIKE 'ext:%'", id).catch(() => null))?.n ?? 0;
      const published = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM catalog WHERE merchant_id=? AND published_item_id IS NOT NULL', id).catch(() => null))?.n ?? 0;
      const shopee = await one<{ shop_name: string | null; shop_id: string }>(env, 'SELECT shop_name,shop_id FROM shopee_connections WHERE account_id=?', id).catch(() => null);
      const google = !!(await one(env, 'SELECT 1 x FROM google_identities WHERE account_id=?', id).catch(() => null));
      const apps = (await many<{ app: string }>(env, 'SELECT app FROM app_connections WHERE account_id=?', id).catch(() => [])).map((x) => x.app);
      const refs = (await one<{ n: number }>(env, 'SELECT COUNT(*) n FROM referrals WHERE referrer_id=?', id).catch(() => null))?.n ?? 0;
      const note = (await one<{ note: string }>(env, 'SELECT note FROM admin_notes WHERE account_id=?', id).catch(() => null))?.note ?? '';
      const log = await many(env, 'SELECT at,action,detail FROM admin_audit WHERE target=? ORDER BY at DESC LIMIT 15', id);
      return json({ account: { ...acc, document: maskDoc(acc.document) }, subscription: sub ? { ...sub, active: sub.status === 'active' && Number(sub.paid_until ?? 0) + GRACE > now } : null, ml: ml?.nickname ?? null, shopee: shopee ? (shopee.shop_name || shopee.shop_id) : null, google, apps, products, external, published, referrals: refs, note, log });
    }
    if (m !== 'POST') return NOT_FOUND();

    if (act === 'ban') {
      const reason = String((await body()).reason ?? '').trim().slice(0, 200);
      if (reason.length < 3) return json({ error: 'Informe o motivo do banimento' }, 400);
      await env.DB.prepare('UPDATE accounts SET banned=1, ban_reason=?, banned_at=? WHERE id=?').bind(reason, now, id).run();
      await audit(env, req, 'ban', id, { email: acc.email, reason });
      return json({ ok: true });
    }
    if (act === 'unban') {
      await env.DB.prepare('UPDATE accounts SET banned=0, ban_reason=NULL, banned_at=NULL WHERE id=?').bind(id).run();
      await audit(env, req, 'unban', id, { email: acc.email });
      return json({ ok: true });
    }
    if (act === 'plan') {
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
    if (act === 'extend') {
      const days = Math.trunc(Number((await body()).days));
      if (!(days >= 1 && days <= 3660)) return json({ error: 'Informe de 1 a 3660 dias' }, 400);
      const sub = await one<{ paid_until: number | null }>(env, 'SELECT paid_until FROM subscriptions WHERE account_id=?', id);
      if (!sub) return json({ error: 'Este usuário não tem assinatura. Defina um plano primeiro.' }, 409);
      const until = Math.max(Number(sub.paid_until ?? 0), now) + days * 86_400_000;
      await env.DB.prepare("UPDATE subscriptions SET status='active', paid_until=?, updated_at=? WHERE account_id=?").bind(until, now, id).run();
      await audit(env, req, 'extend', id, { email: acc.email, days, paid_until: until });
      return json({ ok: true, paid_until: until });
    }
    if (act === 'note') {
      const note = String((await body()).note ?? '').trim().slice(0, 1000);
      await env.DB.prepare('INSERT INTO admin_notes (account_id,note,updated_at) VALUES (?,?,?) ON CONFLICT(account_id) DO UPDATE SET note=excluded.note, updated_at=excluded.updated_at').bind(id, note, now).run();
      await audit(env, req, 'note', id, { chars: note.length });
      return json({ ok: true });
    }
    if (act === 'profile') {
      const b = await body(), name = String(b.name ?? '').trim().slice(0, 120), phone = String(b.phone ?? '').replace(/\D/g, ''), niche = String(b.niche ?? '').trim().slice(0, 80);
      if (name.length < 3) return json({ error: 'Informe o nome completo' }, 400);
      if (phone.length < 10 || phone.length > 11) return json({ error: 'Telefone inválido' }, 400);
      if (await one(env, 'SELECT 1 FROM accounts WHERE phone=? AND id<>?', phone, id)) return json({ error: 'Esse telefone já está em outra conta' }, 409);
      await env.DB.prepare('UPDATE accounts SET name=?, phone=?, niche=? WHERE id=?').bind(name, phone, niche || null, id).run();
      await audit(env, req, 'profile', id, { email: acc.email, before: { name: acc.name, phone: acc.phone, niche: acc.niche }, after: { name, phone, niche } });
      return json({ ok: true });
    }
    if (act === 'reset-password') {
      const A = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = crypto.getRandomValues(new Uint8Array(14));
      const temp = Array.from(rnd, (x) => A[x % A.length]).join('');
      const { salt, hash } = await hashPassword(temp);
      await env.DB.prepare('UPDATE accounts SET pass_salt=?, pass_hash=? WHERE id=?').bind(salt, hash, id).run();
      await audit(env, req, 'reset_password', id, { email: acc.email });
      return json({ ok: true, password: temp });
    }
    if (act === 'delete') {
      if (String((await body()).confirm ?? '').trim().toLowerCase() !== acc.email.toLowerCase()) return json({ error: 'Digite o e-mail da conta para confirmar' }, 400);
      const t = (sql: string) => env.DB.prepare(sql).bind(id).run().catch(() => null);
      for (const tb of ['subscriptions', 'ml_connections', 'shopee_connections', 'events', 'my_suppliers', 'notifications', 'email_log', 'referral_codes', 'google_identities', 'known_devices', 'password_resets', 'email_tokens', 'fulfillment', 'operation_notes', 'supplier_feedback', 'admin_notes']) await t(`DELETE FROM ${tb} WHERE account_id=?`);
      await t('DELETE FROM catalog WHERE merchant_id=?'); await t('DELETE FROM referrals WHERE referred_id=?');
      await env.DB.prepare('DELETE FROM referrals WHERE referrer_id=?').bind(id).run().catch(() => null);
      await env.DB.prepare('DELETE FROM referral_commissions WHERE referrer_id=? OR referred_id=?').bind(id, id).run().catch(() => null);
      await env.DB.prepare('DELETE FROM accounts WHERE id=?').bind(id).run();
      await audit(env, req, 'delete_user', id, { email: acc.email, name: acc.name });
      return json({ ok: true });
    }
    return NOT_FOUND();
  }

  if (route === '/subscriptions' && m === 'GET') {
    const u = new URL(req.url), f = u.searchParams.get('f') ?? 'active', page = Math.max(0, Number(u.searchParams.get('page') ?? 0) | 0);
    const where: string[] = [], bind: unknown[] = [];
    if (f === 'active') { where.push(activeSql); bind.push(now); }
    else if (f === 'expiring') { where.push("s.status='active' AND s.paid_until BETWEEN ? AND ?"); bind.push(now - GRACE, now + 7 * 86_400_000); }
    else if (f === 'pending') where.push("s.status='pending'");
    else if (f === 'expired') { where.push("s.status<>'pending' AND NOT " + activeSql); bind.push(now); }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const sel = (c: string) => `SELECT a.id,a.name,a.email,s.plan,s.method,s.status,s.paid_until${c} FROM subscriptions s JOIN accounts a ON a.id=s.account_id ${w} ORDER BY s.paid_until DESC LIMIT 25 OFFSET ?`;
    let rows: Record<string, unknown>[];
    try { rows = await many(env, sel(',s.cycle'), ...bind, page * 25); } catch { rows = await many(env, sel(''), ...bind, page * 25); }
    const n = (await one<{ n: number }>(env, `SELECT COUNT(*) n FROM subscriptions s JOIN accounts a ON a.id=s.account_id ${w}`, ...bind))?.n ?? 0;
    return json({ items: rows.map((r) => ({ ...r, active: r.status === 'active' && Number(r.paid_until ?? 0) + GRACE > now })), total: n, page });
  }

  if (route === '/ml' && m === 'GET') {
    const rows = await many(env, 'SELECT c.account_id id,c.ml_user_id,c.nickname,c.token_expires_at,a.name,a.email FROM ml_connections c LEFT JOIN accounts a ON a.id=c.account_id ORDER BY a.name LIMIT 200');
    return json({ items: rows, configured: Boolean(env.ML_CLIENT_ID && env.ML_CLIENT_SECRET) });
  }
  if (route === '/integrations' && m === 'GET') {
    const q = (sql: string) => many<Record<string, unknown>>(env, sql).catch(() => []);
    const ml = await q('SELECT c.account_id id,c.nickname detail,c.created_at at,a.name,a.email FROM ml_connections c LEFT JOIN accounts a ON a.id=c.account_id');
    const sp = await q('SELECT c.account_id id,COALESCE(c.shop_name,c.shop_id) detail,c.created_at at,a.name,a.email FROM shopee_connections c LEFT JOIN accounts a ON a.id=c.account_id');
    const gg = await q('SELECT g.account_id id,a.email detail,g.created_at at,a.name,a.email FROM google_identities g LEFT JOIN accounts a ON a.id=g.account_id');
    const ap = await q('SELECT c.account_id id,c.app detail,c.created_at at,a.name,a.email FROM app_connections c LEFT JOIN accounts a ON a.id=c.account_id');
    const byApp: Record<string, number> = {}; for (const r of ap) byApp[String(r.detail)] = (byApp[String(r.detail)] ?? 0) + 1;
    const tag = (rows: Record<string, unknown>[], channel: string): Record<string, unknown>[] => rows.map((r) => ({ ...r, channel }));
    const items = [...tag(ml, 'ml'), ...tag(sp, 'shopee'), ...tag(gg, 'google'), ...tag(ap, 'app')].sort((a, b) => Number(b.at ?? 0) - Number(a.at ?? 0)).slice(0, 200);
    return json({ ml: { count: ml.length, configured: Boolean(env.ML_CLIENT_ID && env.ML_CLIENT_SECRET) }, shopee: { count: sp.length, configured: shopeeConfigured(env) }, google: { count: gg.length, configured: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) }, apps: Object.entries(byApp).map(([app, count]) => ({ app, count })).sort((a, b) => b.count - a.count), items });
  }
  const mlm = route.match(/^\/ml\/([a-f0-9-]{36})\/disconnect$/);
  if (mlm && m === 'POST') {
    const c = await one<{ nickname: string }>(env, 'SELECT nickname FROM ml_connections WHERE account_id=?', mlm[1]);
    if (!c) return json({ error: 'Conexão não encontrada' }, 404);
    await env.DB.prepare('DELETE FROM ml_connections WHERE account_id=?').bind(mlm[1]).run();
    await audit(env, req, 'ml_disconnect', mlm[1], { nickname: c.nickname });
    return json({ ok: true });
  }

  if (route === '/services' && m === 'GET') {
    const rows = await many(env, "SELECT s.id,s.service,s.amount_cents,s.status,s.contact,s.note,s.created_at,s.paid_at,s.delivered_at,a.name,a.email,a.phone FROM service_orders s LEFT JOIN accounts a ON a.id=s.account_id WHERE s.status!='pending' ORDER BY (s.status='paid') DESC, s.created_at DESC LIMIT 100").catch(() => []);
    return json({ items: rows });
  }
  const sd = route.match(/^\/services\/([a-f0-9-]{36})\/deliver$/);
  if (sd && m === 'POST') {
    const r = await env.DB.prepare("UPDATE service_orders SET status='delivered', delivered_at=? WHERE id=? AND status='paid'").bind(now, sd[1]).run();
    if (!r.meta.changes) return json({ error: 'Pedido não encontrado ou já entregue' }, 409);
    await audit(env, req, 'service_delivered', sd[1], {});
    return json({ ok: true });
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

  if (route === '/settings' && m === 'GET') { mCache.at = 0; const c = await cfg(env); return json({ maintenance: c.on, message: c.msg, announce: c.announce, signups_open: c.signupsOpen }); }
  if (route === '/settings' && m === 'POST') {
    const b = await body(), done: Record<string, unknown> = {};
    if ('maintenance' in b) { const on = b.maintenance === true, msg = String(b.message ?? '').trim().slice(0, 200); await setSetting(env, 'maintenance', on ? '1' : '0'); await setSetting(env, 'maintenance_msg', msg); done.maintenance = { on, msg }; await audit(env, req, 'maintenance', null, { on, msg }); }
    if ('announce_on' in b) { const on = b.announce_on === true, text = String(b.announce_text ?? '').trim().slice(0, 240), kind = b.announce_kind === 'warn' ? 'warn' : 'info';
      if (on && text.length < 3) return json({ error: 'Escreva o texto do comunicado' }, 400);
      await setSetting(env, 'announce_on', on ? '1' : '0'); await setSetting(env, 'announce_text', text); await setSetting(env, 'announce_kind', kind); done.announce = { on, text, kind }; await audit(env, req, 'announce', null, { on, text, kind }); }
    if ('signups_open' in b) { const open = b.signups_open === true; await setSetting(env, 'signups_closed', open ? '0' : '1'); done.signups_open = open; await audit(env, req, 'signups', null, { open }); }
    return json({ ok: true, ...done });
  }

  if (route === '/system' && m === 'GET') {
    const sec: Record<string, boolean> = { ML_CLIENT_ID: !!env.ML_CLIENT_ID, ML_CLIENT_SECRET: !!env.ML_CLIENT_SECRET, SESSION_SECRET: !!env.SESSION_SECRET, APPLYFY_PUBLIC_KEY: !!env.APPLYFY_PUBLIC_KEY, APPLYFY_SECRET_KEY: !!env.APPLYFY_SECRET_KEY, RESEND_API_KEY: !!env.RESEND_API_KEY, GOOGLE_CLIENT_ID: !!env.GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET: !!env.GOOGLE_CLIENT_SECRET, ANTHROPIC_API_KEY: !!env.ANTHROPIC_API_KEY, TURNSTILE_SECRET: !!env.TURNSTILE_SECRET, SHOPEE_PARTNER_ID: !!env.SHOPEE_PARTNER_ID, SHOPEE_PARTNER_KEY: !!env.SHOPEE_PARTNER_KEY };
    const counts: Record<string, number | null> = {};
    for (const t of ['accounts', 'subscriptions', 'ml_connections', 'shopee_connections', 'google_identities', 'app_connections', 'catalog', 'my_suppliers', 'events', 'notifications', 'referrals', 'admin_audit']) counts[t] = (await one<{ n: number }>(env, `SELECT COUNT(*) n FROM ${t}`).catch(() => null))?.n ?? null;
    return json({ secrets: sec, counts, app_url: env.APP_URL, ip_allowlist: Boolean((env.ADMIN_IPS ?? '').trim()) });
  }

  if (route === '/security' && m === 'GET') {
    const failed24 = (await one<{ n: number }>(env, "SELECT COUNT(*) n FROM admin_audit WHERE action='login_failed' AND at>?", now - 86_400_000))?.n ?? 0;
    const recent = await many(env, "SELECT at,ip FROM admin_audit WHERE action='login_failed' ORDER BY at DESC LIMIT 8");
    const logins = await many(env, "SELECT at,ip FROM admin_audit WHERE action='login' ORDER BY at DESC LIMIT 5");
    const sessions = await many<{ id: string; ip: string; created_at: number; last_seen: number; expires_at: number }>(env, 'SELECT id,ip,created_at,last_seen,expires_at FROM admin_sessions WHERE expires_at>? AND last_seen>? ORDER BY last_seen DESC', now, now - IDLE_MS);
    return json({ failed24, recent, logins, sessions: sessions.map((x) => ({ h: x.id.slice(0, 12), ip: x.ip, created_at: x.created_at, last_seen: x.last_seen, expires_at: x.expires_at, current: x.id === sess.id })), ip_allowlist: Boolean((env.ADMIN_IPS ?? '').trim()) });
  }
  const sr = route.match(/^\/sessions\/([a-f0-9]{12})\/revoke$/);
  if (sr && m === 'POST') {
    const row = await one<{ id: string }>(env, 'SELECT id FROM admin_sessions WHERE id LIKE ?', sr[1] + '%');
    if (!row) return json({ error: 'Sessão não encontrada' }, 404);
    await env.DB.prepare('DELETE FROM admin_sessions WHERE id=?').bind(row.id).run();
    await audit(env, req, 'revoke_session', null, { handle: sr[1] });
    return json({ ok: true, self: row.id === sess.id }, 200, row.id === sess.id ? { 'set-cookie': cookieClear } : {});
  }

  if (route === '/audit' && m === 'GET') {
    const u = new URL(req.url), q = (u.searchParams.get('q') ?? '').trim().slice(0, 40), page = Math.max(0, Number(u.searchParams.get('page') ?? 0) | 0);
    const w = q ? "WHERE action LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\'" : '', b = q ? [like(q), like(q)] : [];
    const items = await many(env, `SELECT at,action,target,detail,ip FROM admin_audit ${w} ORDER BY at DESC LIMIT 50 OFFSET ?`, ...b, page * 50);
    const total = (await one<{ n: number }>(env, `SELECT COUNT(*) n FROM admin_audit ${w}`, ...b))?.n ?? 0;
    return json({ items, total, page });
  }
  return NOT_FOUND();
}

/* ---------- página /stk/ ---------- */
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
  if (url.pathname === '/stk') return new Response(null, { status: 302, headers: { location: '/stk/' } });
  const r = await env.ASSETS.fetch(req);
  const h = new Headers(r.headers); for (const [k, v] of Object.entries(PAGE_HEADERS)) h.set(k, v);
  return new Response(r.body, { status: r.status, headers: h });
}
