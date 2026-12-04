import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { adminApi, adminEnabled, announcement, isBanned, maintenance, signupsOpen, totpMatch, type AdminEnv } from '../src/admin.ts';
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
  const r = await call(env, '/api/stk/login', { body: { email: 'boss@stark.test', password: PASS, code: code(B32, step) }, ip: `9.9.9.${ipN++}` });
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
  assert.equal((await call(env, '/api/stk/session')).status, 404);
  assert.equal((await call(env, '/api/stk/login', { body: {} })).status, 404);
});

test('login exige e-mail, senha e código; reuso do código é barrado', async () => {
  const { env } = await setup();
  const bad = async (b: Record<string, string>) => (await call(env, '/api/stk/login', { body: b, ip: `9.9.9.${ipN++}` })).status;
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
  for (let i = 0; i < 8; i++) last = (await call(env, '/api/stk/login', { body: { email: 'x@y.z', password: 'x', code: '000000' }, ip: '7.7.7.7' })).status;
  assert.equal(last, 429);
});

test('rotas protegidas respondem 404 sem sessão e 403 sem CSRF', async () => {
  const { env } = await setup();
  assert.equal((await call(env, '/api/stk/stats')).status, 404);
  assert.equal((await call(env, '/api/stk/users')).status, 404);
  assert.equal((await call(env, '/api/stk/stats', { cookie: '__Host-sd_admin=' + 'a'.repeat(64) })).status, 404);
  const { cookie, csrf } = await login(env);
  assert.equal((await call(env, '/api/stk/stats', { cookie })).status, 200);
  const u = '/api/stk/users/11111111-1111-1111-1111-111111111111/ban';
  assert.equal((await call(env, u, { cookie, body: { reason: 'fraude' } })).status, 403);
  assert.equal((await call(env, u, { cookie, csrf: 'x'.repeat(32), body: { reason: 'fraude' } })).status, 403);
  assert.equal((await call(env, u, { cookie, csrf, body: { reason: 'fraude' } })).status, 200);
});

test('sessão presa ao navegador e encerrada no logout', async () => {
  const { env } = await setup();
  const { cookie, csrf } = await login(env);
  assert.equal((await call(env, '/api/stk/stats', { cookie, ua: 'Outro navegador completamente diferente' })).status, 404);
  assert.equal((await call(env, '/api/stk/logout', { cookie, csrf, body: {} })).status, 404, 'sessão já foi derrubada pelo UA diferente');
  const b = await login(env, Math.floor(Date.now() / 30000) + 1); // o código da janela anterior já foi usado
  assert.equal((await call(env, '/api/stk/logout', { cookie: b.cookie, csrf: b.csrf, body: {} })).status, 200);
  assert.equal((await call(env, '/api/stk/stats', { cookie: b.cookie })).status, 404);
});

test('banir, desbanir e exigir motivo', async () => {
  const { env } = await setup();
  const { cookie, csrf } = await login(env), id = '11111111-1111-1111-1111-111111111111';
  assert.equal((await call(env, `/api/stk/users/${id}/ban`, { cookie, csrf, body: { reason: '' } })).status, 400);
  assert.equal(await isBanned(env, id), false);
  assert.equal((await call(env, `/api/stk/users/${id}/ban`, { cookie, csrf, body: { reason: 'chargeback' } })).status, 200);
  assert.equal(await isBanned(env, id), true);
  const det = (await (await call(env, `/api/stk/users/${id}`, { cookie })).json()) as { account: { banned: number; document: string } };
  assert.equal(det.account.banned, 1);
  assert.equal(det.account.document.includes('123456789'), false, 'CPF vem mascarado');
  assert.equal((await call(env, `/api/stk/users/${id}/unban`, { cookie, csrf, body: {} })).status, 200);
  assert.equal(await isBanned(env, id), false);
  assert.equal((await call(env, '/api/stk/users/not-a-uuid', { cookie })).status, 404);
});

test('alterar plano cria e atualiza a assinatura', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env), id = '22222222-2222-2222-2222-222222222222', url = `/api/stk/users/${id}/plan`;
  assert.equal((await call(env, url, { cookie, csrf, body: { plan: 'ouro' } })).status, 400);
  assert.equal((await call(env, url, { cookie, csrf, body: { plan: 'pro', cycle: 'year', days: 30 } })).status, 200);
  let s = db.prepare('SELECT plan,status,method,cycle,paid_until FROM subscriptions WHERE account_id=?').get(id) as { plan: string; status: string; method: string; cycle: string; paid_until: number };
  assert.deepEqual([s.plan, s.status, s.method, s.cycle], ['pro', 'active', 'admin', 'year']);
  assert.ok(Math.abs(s.paid_until - (Date.now() + 30 * 86400000)) < 60000);
  const st = (await (await call(env, '/api/stk/stats', { cookie })).json()) as { active: number; mrr_cents: number; byPlan: Record<string, number> };
  assert.equal(st.active, 1); assert.equal(st.byPlan.pro, 1); assert.ok(st.mrr_cents > 0);
  assert.equal((await call(env, url, { cookie, csrf, body: { plan: 'none' } })).status, 200);
  s = db.prepare('SELECT plan,status,method,cycle,paid_until FROM subscriptions WHERE account_id=?').get(id) as typeof s;
  assert.equal(s.status, 'canceled');
});

test('busca de usuários trata % e _ como texto', async () => {
  const { env } = await setup();
  const { cookie } = await login(env);
  const all = (await (await call(env, '/api/stk/users', { cookie })).json()) as { total: number };
  assert.equal(all.total, 2);
  const pct = (await (await call(env, '/api/stk/users?q=' + encodeURIComponent('100%'), { cookie })).json()) as { items: { name: string }[] };
  assert.deepEqual(pct.items.map((x) => x.name), ['Bruno 100%']);
  const wild = (await (await call(env, '/api/stk/users?q=' + encodeURIComponent('%'), { cookie })).json()) as { total: number };
  assert.equal(wild.total, 1, '% sozinho só casa com quem tem % no nome');
  const sqli = await call(env, '/api/stk/users?q=' + encodeURIComponent("' OR 1=1 --"), { cookie });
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
  assert.equal((await call(env, `/api/stk/withdrawals/${w1}/pay`, { cookie, csrf, body: {} })).status, 200);
  assert.equal((await call(env, `/api/stk/withdrawals/${w1}/pay`, { cookie, csrf, body: {} })).status, 409, 'não paga duas vezes');
  assert.equal((await call(env, `/api/stk/withdrawals/${w2}/reject`, { cookie, csrf, body: {} })).status, 200);
  assert.equal((db.prepare("SELECT status FROM referral_commissions WHERE id='c1'").get() as { status: string }).status, 'paid');
  const c2 = db.prepare("SELECT status,withdrawal_id FROM referral_commissions WHERE id='c2'").get() as { status: string; withdrawal_id: string | null };
  assert.deepEqual([c2.status, c2.withdrawal_id], ['pending', null]);
});

test('manutenção liga e desliga e tudo fica no log de auditoria', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env);
  assert.equal((await maintenance(env)).on, false);
  assert.equal((await call(env, '/api/stk/settings', { cookie, csrf, body: { maintenance: true, message: 'Voltamos já' } })).status, 200);
  const m = await maintenance(env); assert.equal(m.on, true); assert.equal(m.msg, 'Voltamos já');
  assert.equal((await call(env, '/api/stk/settings', { cookie, csrf, body: { maintenance: false, message: '' } })).status, 200);
  assert.equal((await maintenance(env)).on, false);
  const acts = (db.prepare('SELECT action FROM admin_audit').all() as { action: string }[]).map((x) => x.action);
  assert.ok(acts.includes('login') && acts.filter((x) => x === 'maintenance').length === 2);
  const log = (await (await call(env, '/api/stk/audit', { cookie })).json()) as { items: unknown[] };
  assert.ok(log.items.length >= 3);
});

test('lista de IPs permitidos esconde o admin dos outros', async () => {
  const { env } = await setup({ ADMIN_IPS: '1.2.3.4' });
  assert.equal((await call(env, '/api/stk/session', { ip: '5.6.7.8' })).status, 404);
  assert.equal((await call(env, '/api/stk/session', { ip: '1.2.3.4' })).status, 200);
});

test('v2: estender dias, anotação, editar dados, senha temporária', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env), id = '11111111-1111-1111-1111-111111111111', u = `/api/stk/users/${id}`;
  assert.equal((await call(env, `${u}/extend`, { cookie, csrf, body: { days: 5 } })).status, 409, 'sem assinatura');
  await call(env, `${u}/plan`, { cookie, csrf, body: { plan: 'start', days: 10 } });
  const before = (db.prepare('SELECT paid_until p FROM subscriptions WHERE account_id=?').get(id) as { p: number }).p;
  assert.equal((await call(env, `${u}/extend`, { cookie, csrf, body: { days: 0 } })).status, 400);
  assert.equal((await call(env, `${u}/extend`, { cookie, csrf, body: { days: 7 } })).status, 200);
  assert.equal((db.prepare('SELECT paid_until p FROM subscriptions WHERE account_id=?').get(id) as { p: number }).p, before + 7 * 86400000);
  assert.equal((await call(env, `${u}/note`, { cookie, csrf, body: { note: 'cliente vip' } })).status, 200);
  assert.equal(((await (await call(env, u, { cookie })).json()) as { note: string }).note, 'cliente vip');
  assert.equal((await call(env, `${u}/profile`, { cookie, csrf, body: { name: 'A', phone: '11999990000' } })).status, 400);
  assert.equal((await call(env, `${u}/profile`, { cookie, csrf, body: { name: 'Ana Maria', phone: '11988880000' } })).status, 409, 'telefone de outro');
  assert.equal((await call(env, `${u}/profile`, { cookie, csrf, body: { name: 'Ana Maria', phone: '(11) 97777-0000', niche: 'pet' } })).status, 200);
  assert.deepEqual({ ...(db.prepare('SELECT name,phone,niche FROM accounts WHERE id=?').get(id) as object) }, { name: 'Ana Maria', phone: '11977770000', niche: 'pet' });
  const rp = (await (await call(env, `${u}/reset-password`, { cookie, csrf, body: {} })).json()) as { password: string };
  assert.ok(rp.password.length >= 12);
  const a = db.prepare('SELECT pass_salt s,pass_hash h FROM accounts WHERE id=?').get(id) as { s: string; h: string };
  const { checkPassword } = await import('../src/auth.ts');
  assert.equal(await checkPassword(rp.password, a.s, a.h), true);
  const log = (db.prepare("SELECT detail FROM admin_audit WHERE action='reset_password'").get() as { detail: string }).detail;
  assert.equal(log.includes(rp.password), false, 'senha não vai para a auditoria');
});

test('v2: excluir conta exige o e-mail e apaga os dados', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env), id = '22222222-2222-2222-2222-222222222222', u = `/api/stk/users/${id}`;
  await call(env, `${u}/plan`, { cookie, csrf, body: { plan: 'start' } });
  db.prepare("INSERT INTO ml_connections (account_id,nickname) VALUES (?,'loja')").run(id);
  assert.equal((await call(env, `${u}/delete`, { cookie, csrf, body: { confirm: 'outro@x.com' } })).status, 400);
  assert.equal((await call(env, `${u}/delete`, { cookie, csrf, body: { confirm: 'BRUNO@x.com' } })).status, 200);
  for (const t of ['accounts', 'subscriptions', 'ml_connections']) assert.equal((db.prepare(`SELECT COUNT(*) n FROM ${t} WHERE ${t === 'accounts' ? 'id' : 'account_id'}=?`).get(id) as { n: number }).n, 0, t);
  assert.equal((db.prepare('SELECT COUNT(*) n FROM accounts').get() as { n: number }).n, 1);
});

test('v2: assinaturas, Mercado Livre, sistema, segurança e auditoria', async () => {
  const { env, db } = await setup();
  const { cookie, csrf } = await login(env), id = '11111111-1111-1111-1111-111111111111';
  await call(env, `/api/stk/users/${id}/plan`, { cookie, csrf, body: { plan: 'start', days: 3 } });
  const s1 = (await (await call(env, '/api/stk/subscriptions?f=expiring', { cookie })).json()) as { total: number; items: { name: string }[] };
  assert.equal(s1.total, 1); assert.equal(s1.items[0].name, 'Ana Souza');
  assert.equal(((await (await call(env, '/api/stk/subscriptions?f=pending', { cookie })).json()) as { total: number }).total, 0);
  db.prepare("INSERT INTO ml_connections (account_id,ml_user_id,nickname) VALUES (?,'123','LOJA_ANA')").run(id);
  const ml = (await (await call(env, '/api/stk/ml', { cookie })).json()) as { items: { nickname: string }[]; configured: boolean };
  assert.equal(ml.items[0].nickname, 'LOJA_ANA'); assert.equal(ml.configured, false);
  assert.equal((await call(env, `/api/stk/ml/${id}/disconnect`, { cookie, csrf, body: {} })).status, 200);
  assert.equal((await call(env, `/api/stk/ml/${id}/disconnect`, { cookie, csrf, body: {} })).status, 404);
  const sys = (await (await call(env, '/api/stk/system', { cookie })).json()) as { secrets: Record<string, boolean>; counts: Record<string, number> };
  assert.equal(sys.secrets.SESSION_SECRET, true); assert.equal(sys.secrets.ML_CLIENT_ID, false); assert.equal(sys.counts.accounts, 2);
  assert.equal(JSON.stringify(sys).includes('"s"'), false, 'nunca devolve o valor dos segredos');
  const st = (await (await call(env, '/api/stk/stats', { cookie })).json()) as { series: { n: number }[]; recent: unknown[]; expiring: unknown[] };
  assert.equal(st.series.length, 30); assert.equal(st.series.reduce((a, x) => a + x.n, 0), 2); assert.equal(st.recent.length, 2); assert.equal(st.expiring.length, 1);
  await call(env, '/api/stk/login', { body: { email: 'boss@stark.test', password: 'errada', code: '000000' }, ip: '8.8.8.8' });
  const sec = (await (await call(env, '/api/stk/security', { cookie })).json()) as { failed24: number; sessions: { h: string; current: boolean }[] };
  assert.equal(sec.failed24, 1); assert.equal(sec.sessions.length, 1); assert.equal(sec.sessions[0].current, true);
  const other = await login(env, Math.floor(Date.now() / 30000) + 1);
  const list = (await (await call(env, '/api/stk/security', { cookie })).json()) as { sessions: { h: string; current: boolean }[] };
  const h = list.sessions.find((x) => !x.current)!.h;
  assert.equal((await call(env, `/api/stk/sessions/${h}/revoke`, { cookie, csrf, body: {} })).status, 200);
  assert.equal((await call(env, '/api/stk/stats', { cookie: other.cookie })).status, 404, 'sessão revogada');
  const au = (await (await call(env, '/api/stk/audit?q=plan', { cookie })).json()) as { total: number; items: { action: string }[] };
  assert.equal(au.total, 1); assert.equal(au.items[0].action, 'plan');
  const csv = await (await call(env, '/api/stk/users/export.csv', { cookie })).text();
  assert.match(csv, /^nome,email,telefone/); assert.match(csv, /"Ana Souza","ana@x.com"/);
});

test('v2: CSV não executa fórmulas e comunicado/cadastros respeitam os controles', async () => {
  const { env, db } = await setup();
  db.prepare("UPDATE accounts SET name='=HYPERLINK(\"x\")' WHERE id='22222222-2222-2222-2222-222222222222'").run();
  const { cookie, csrf } = await login(env);
  const csv = await (await call(env, '/api/stk/users/export.csv', { cookie })).text();
  assert.match(csv, /"'=HYPERLINK/);
  assert.equal(await signupsOpen(env), true); assert.equal(await announcement(env), null);
  assert.equal((await call(env, '/api/stk/settings', { cookie, csrf, body: { announce_on: true, announce_text: '' } })).status, 400);
  await call(env, '/api/stk/settings', { cookie, csrf, body: { announce_on: true, announce_text: 'Novidade!', announce_kind: 'warn', signups_open: false } });
  assert.deepEqual(await announcement(env), { text: 'Novidade!', kind: 'warn' }); assert.equal(await signupsOpen(env), false);
  const g = (await (await call(env, '/api/stk/settings', { cookie })).json()) as { signups_open: boolean; announce: { on: boolean } };
  assert.equal(g.signups_open, false); assert.equal(g.announce.on, true);
  await call(env, '/api/stk/settings', { cookie, csrf, body: { announce_on: false, announce_text: '', signups_open: true } });
  assert.equal(await announcement(env), null); assert.equal(await signupsOpen(env), true);
});
