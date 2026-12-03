import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { adminApi, adminEnabled, isBanned, maintenance, totpMatch, type AdminEnv } from '../src/admin.ts';
import { hashPassword } from '../src/auth.ts';

const B32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // "12345678901234567890"
const PASS = 'Correct-Horse-Battery-9';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36';

function d1(db: DatabaseSync) {
  const prep = (sql: string) => { let args: unknown[] = []; return {
    bind(...a: unknown[]) { args = a; return this; },
    async first() { return db.prepare(sql).get(...(args as never[])) ?? null; },
    async all() { return { results: db.prepare(sql).all(...(args as never[])) }; },
    async run() { const r = db.prepare(sql).run(...(args as never[])); return { meta: { changes: Number(r.changes) } }; },
    _run() { return db.prepare(sql).run(...(args as never[])); },
  }; };
  return { prepare: prep, async batch(list: { _run(): unknown }[]) { for (const s of list) s._run(); return []; } };
}
function code(secretB32 = B32, step = Math.floor(Date.now() / 30000)) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = 0, val = 0; const out: number[] = [];
  for (const ch of secretB32) { val = (val << 5) | A.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', Buffer.from(out)).update(msg).digest(); const o = h[19] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000).padStart(6, '0');
}
async function setup(extra: Partial<AdminEnv> = {}) {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const { salt, hash } = await hashPassword(PASS);
  const env = { DB: d1(db), APP_URL: 'https://stark.test', SESSION_SECRET: 's', ADMIN_EMAIL: 'boss@stark.test', ADMIN_PASS_HASH: `${salt}:${hash}`, ADMIN_TOTP_SECRET: B32, ...extra } as unknown as AdminEnv;
  db.prepare("INSERT INTO accounts (id,name,email,phone,document,pass_salt,pass_hash,created_at) VALUES ('11111111-1111-1111-1111-111111111111','Ana Souza','ana@x.com','11999990000','12345678909','s','h',?)").run(Date.now());
  db.prepare("INSERT INTO accounts (id,name,email,phone,document,pass_salt,pass_hash,created_at) VALUES ('22222222-2222-2222-2222-222222222222','Bruno 100%','bruno@x.com','11988880000','12345678909','s','h',?)").run(Date.now() - 1000);
  return { db, env };
}
let ipN = 10;
const call = (env: AdminEnv, path: string, o: { method?: string; body?: unknown; cookie?: string; csrf?: string; ip?: string; ua?: string } = {}) =>
  adminApi(new Request(`https://stark.test${path}`, { method: o.method ?? (o.body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', 'user-agent': o.ua ?? UA, 'cf-connecting-ip': o.ip ?? `9.9.9.${ipN}`, ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.csrf ? { 'x-csrf-token': o.csrf } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined }), env, path.split('?')[0]) as Promise<Response>;
async function login(env: AdminEnv, step?: number) {
  const r = await call(env, '/api/admin/login', { body: { email: 'boss@stark.test', password: PASS, code: code(B32, step) }, ip: `9.9.9.${ipN++}` });
  const cookie = (r.headers.get('set-cookie') ?? '').split(';')[0];
  return { r, cookie, csrf: r.status === 200 ? ((await r.json()) as { csrf: string }).csrf : '' };
}

test('TOTP segue o vetor da RFC 6238', async () => {
  assert.equal(await totpMatch(B32, '287082', 59_000), 1);
  assert.equal(await totpMatch(B32, '000000', 59_000), null);
  assert.equal(await totpMatch(B32, 'abcdef', 59_000), null);
});

test('sem segredos configurados o admin não existe', async () => {
  const { env } = await setup({ ADMIN_PASS_HASH: undefined });
  assert.equal(adminEnabled(env), false);
  assert.equal((await call(env, '/api/admin/session')).status, 404);
  assert.equal((await call(env, '/api/admin/login', { body: {} })).status, 404);
});

test('login exige e-mail, senha e código; reuso do código é barrado', async () => {
  const { env } = await setup();
  const bad = async (b: Record<string, string>) => (await call(env, '/api/admin/login', { body: b, ip: `9.9.9.${ipN++}` })).status;
  assert.equal(await bad({ email: 'boss@stark.test', password: 'errada', code: code() }), 401);
  assert.equal(await bad({ email: 'outro@stark.test', password: PASS, code: code() }), 401);
  assert.equal(await bad({ email: 'boss@stark.test', password: PASS, code: '123456' }), 401);
  const ok = await login(env, Math.floor(Date.now() / 30000));
  assert.equal(ok.r.status, 200);
  assert.match(ok.r.headers.get('set-cookie') ?? '', /__Host-sd_admin=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Strict/);
  assert.equal((await login(env, Math.floor(Date.now() / 30000))).r.status, 401, 'mesmo código não pode ser reusado');
});

test('limite de tentativas por IP', async () => {
  const { env } = await setup();
  let last = 0;
  for (let i = 0; i < 8; i++) last = (await call(env, '/api/admin/login', { body: { email: 'x@y.z', password: 'x', code: '000000' }, ip: '7.7.7.7' })).status;
  assert.equal(last, 429);
});

test('rotas protegidas respondem 404 sem sessão e 403 sem CSRF', async () => {
  const { env } = await setup();
  assert.equal((await call(env, '/api/admin/stats')).status, 404);
  assert.equal((await call(env, '/api/admin/users')).status, 404);
  assert.equal((await call(env, '/api/admin/stats', { cookie: '__Host-sd_admin=' + 'a'.repeat(64) })).status, 404);
  const { cookie, csrf } = await login(env);
  assert.equal((await call(env, '/api/admin/stats', { cookie })).status, 200);
  const u = '/api/admin/users/11111111-1111-1111-1111-111111111111/ban';
  assert.equal((await call(env, u, { cookie, body: { reason: 'fraude' } })).status, 403);
  assert.equal((await call(env, u, { cookie, csrf: 'x'.repeat(32), body: { reason: 'fraude' } })).status, 403);
  assert.equal((await call(env, u, { cookie, csrf, body: { reason: 'fraude' } })).status, 200);
});

test('sessão presa ao navegador e encerrada no logout', async () => {
  const { env } = await setup();
  const { cookie, csrf } = await login(env);
  assert.equal((await call(env, '/api/admin/stats', { cookie, ua: 'Outro navegador completamente diferente' })).status, 404);
  assert.equal((await call(env, '/api/admin/logout', { cookie, csrf, body: {} })).status, 404, 'sessão já foi derrubada pelo UA diferente');
  const b = await login(env, Math.floor(Date.now() / 30000) + 1); // o código da janela anterior já foi usado
  assert.equal((await call(env, '/api/admin/logout', { cookie: b.cookie, csrf: b.csrf, body: {} })).status, 200);
  assert.equal((await call(env, '/api/admin/stats', { cookie: b.cookie })).status, 404);
});

test('banir, desbanir e exigir motivo', async () => {
  const { env } = await setup();
  const { cookie, csrf } = await login(env), id = '11111111-1111-1111-1111-111111111111';
  assert.equal((await call(env, `/api/admin/users/${id}/ban`, { cookie, csrf, body: { reason: '' } })).status, 400);
  assert.equal(await isBanned(env, id), false);
  assert.equal((await call(env, `/api/admin/users/${id}/ban`, { cookie, csrf, body: { reason: 'chargeback' } })).status, 200);
  assert.equal(await isBanned(env, id), true);
  const det = (await (await call(env, `/api/admin/users/${id}`, { cookie })).json()) as { account: { banned: number; document: string } };
  assert.equal(det.account.banned, 1);
  assert.equal(det.account.document.includes('123456789'), false, 'CPF vem mascarado');
  assert.equal((await call(env, `/api/admin/users/${id}/unban`, { cookie, csrf, body: {} })).status, 200);
  assert.equal(await isBanned(env, id), false);
  assert.equal((await call(env, '/api/admin/users/not-a-uuid', { cookie })).status, 404);
});

test('alterar plano cria e atualiza a assinatura', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env), id = '22222222-2222-2222-2222-222222222222', url = `/api/admin/users/${id}/plan`;
  assert.equal((await call(env, url, { cookie, csrf, body: { plan: 'ouro' } })).status, 400);
  assert.equal((await call(env, url, { cookie, csrf, body: { plan: 'pro', cycle: 'year', days: 30 } })).status, 200);
  let s = db.prepare('SELECT plan,status,method,cycle,paid_until FROM subscriptions WHERE account_id=?').get(id) as { plan: string; status: string; method: string; cycle: string; paid_until: number };
  assert.deepEqual([s.plan, s.status, s.method, s.cycle], ['pro', 'active', 'admin', 'year']);
  assert.ok(Math.abs(s.paid_until - (Date.now() + 30 * 86400000)) < 60000);
  const st = (await (await call(env, '/api/admin/stats', { cookie })).json()) as { active: number; mrr_cents: number; byPlan: Record<string, number> };
  assert.equal(st.active, 1); assert.equal(st.byPlan.pro, 1); assert.ok(st.mrr_cents > 0);
  assert.equal((await call(env, url, { cookie, csrf, body: { plan: 'none' } })).status, 200);
  s = db.prepare('SELECT plan,status,method,cycle,paid_until FROM subscriptions WHERE account_id=?').get(id) as typeof s;
  assert.equal(s.status, 'canceled');
});

test('busca de usuários trata % e _ como texto', async () => {
  const { env } = await setup();
  const { cookie } = await login(env);
  const all = (await (await call(env, '/api/admin/users', { cookie })).json()) as { total: number };
  assert.equal(all.total, 2);
  const pct = (await (await call(env, '/api/admin/users?q=' + encodeURIComponent('100%'), { cookie })).json()) as { items: { name: string }[] };
  assert.deepEqual(pct.items.map((x) => x.name), ['Bruno 100%']);
  const wild = (await (await call(env, '/api/admin/users?q=' + encodeURIComponent('%'), { cookie })).json()) as { total: number };
  assert.equal(wild.total, 1, '% sozinho só casa com quem tem % no nome');
  const sqli = await call(env, '/api/admin/users?q=' + encodeURIComponent("' OR 1=1 --"), { cookie });
  assert.equal(sqli.status, 200); assert.equal(((await sqli.json()) as { total: number }).total, 0);
});

test('saque: pagar e recusar devolvem comissões', async () => {
  const { env, db } = await setup();
  const a = '11111111-1111-1111-1111-111111111111', w1 = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', w2 = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  db.prepare("INSERT INTO referral_withdrawals (id,account_id,amount_cents,pix_key,status,created_at) VALUES (?,?,?,?, 'requested',?)").run(w1, a, 5000, 'a@pix', Date.now());
  db.prepare("INSERT INTO referral_withdrawals (id,account_id,amount_cents,pix_key,status,created_at) VALUES (?,?,?,?, 'requested',?)").run(w2, a, 3000, 'b@pix', Date.now());
  db.prepare("INSERT INTO referral_commissions (id,referrer_id,referred_id,ref,amount_cents,status,created_at,withdrawal_id) VALUES ('c1',?,'r1','2026-01',5000,'requested',?,?)").run(a, Date.now(), w1);
  db.prepare("INSERT INTO referral_commissions (id,referrer_id,referred_id,ref,amount_cents,status,created_at,withdrawal_id) VALUES ('c2',?,'r2','2026-01',3000,'requested',?,?)").run(a, Date.now(), w2);
  const { cookie, csrf } = await login(env);
  assert.equal((await call(env, `/api/admin/withdrawals/${w1}/pay`, { cookie, csrf, body: {} })).status, 200);
  assert.equal((await call(env, `/api/admin/withdrawals/${w1}/pay`, { cookie, csrf, body: {} })).status, 409, 'não paga duas vezes');
  assert.equal((await call(env, `/api/admin/withdrawals/${w2}/reject`, { cookie, csrf, body: {} })).status, 200);
  assert.equal((db.prepare("SELECT status FROM referral_commissions WHERE id='c1'").get() as { status: string }).status, 'paid');
  const c2 = db.prepare("SELECT status,withdrawal_id FROM referral_commissions WHERE id='c2'").get() as { status: string; withdrawal_id: string | null };
  assert.deepEqual([c2.status, c2.withdrawal_id], ['pending', null]);
});

test('manutenção liga e desliga e tudo fica no log de auditoria', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env);
  assert.equal((await maintenance(env)).on, false);
  assert.equal((await call(env, '/api/admin/settings', { cookie, csrf, body: { maintenance: true, message: 'Voltamos já' } })).status, 200);
  const m = await maintenance(env); assert.equal(m.on, true); assert.equal(m.msg, 'Voltamos já');
  assert.equal((await call(env, '/api/admin/settings', { cookie, csrf, body: { maintenance: false, message: '' } })).status, 200);
  assert.equal((await maintenance(env)).on, false);
  const acts = (db.prepare('SELECT action FROM admin_audit').all() as { action: string }[]).map((x) => x.action);
  assert.ok(acts.includes('login') && acts.filter((x) => x === 'maintenance').length === 2);
  const log = (await (await call(env, '/api/admin/audit', { cookie })).json()) as { items: unknown[] };
  assert.ok(log.items.length >= 3);
});

test('lista de IPs permitidos esconde o admin dos outros', async () => {
  const { env } = await setup({ ADMIN_IPS: '1.2.3.4' });
  assert.equal((await call(env, '/api/admin/session', { ip: '5.6.7.8' })).status, 404);
  assert.equal((await call(env, '/api/admin/session', { ip: '1.2.3.4' })).status, 200);
});
