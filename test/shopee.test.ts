import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { shopeeAccess, shopeeAuthUrl, shopeeConfigured, shopeeConn, shopeeConnect, shopeeSign } from '../src/shopee.ts';
import type { Env } from '../src/ml.ts';

function d1(db: DatabaseSync) {
  return { prepare(sql: string) { let a: unknown[] = []; return {
    bind(...x: unknown[]) { a = x; return this; },
    async first() { return db.prepare(sql).get(...(a as never[])) ?? null; },
    async run() { db.prepare(sql).run(...(a as never[])); return {}; },
  }; } };
}
function setup() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  return { db, env: { DB: d1(db), APP_URL: 'https://stark.test', SHOPEE_PARTNER_ID: '1000123', SHOPEE_PARTNER_KEY: 'chave-secreta' } as unknown as Env };
}

test('assinatura da Shopee: partner_id + path + timestamp (+ token + shop_id)', async () => {
  const { env } = setup();
  const ref = (base: string) => createHmac('sha256', 'chave-secreta').update(base).digest('hex');
  assert.equal(await shopeeSign(env, '/api/v2/shop/auth_partner', 1700000000), ref('1000123/api/v2/shop/auth_partner1700000000'));
  assert.equal(await shopeeSign(env, '/api/v2/shop/get_shop_info', 1700000000, 'tok', '555'), ref('1000123/api/v2/shop/get_shop_info1700000000tok555'));
});

test('sem credenciais a Shopee fica desligada', () => {
  assert.equal(shopeeConfigured({ DB: {}, APP_URL: '' } as unknown as Env), false);
  assert.equal(shopeeConfigured(setup().env), true);
});

test('URL de autorização leva partner_id, sign e o retorno com state', async () => {
  const { env } = setup();
  const u = new URL(await shopeeAuthUrl(env, 'abc'));
  assert.equal(u.origin + u.pathname, 'https://partner.shopeemobile.com/api/v2/shop/auth_partner');
  assert.equal(u.searchParams.get('partner_id'), '1000123');
  assert.match(u.searchParams.get('sign') ?? '', /^[a-f0-9]{64}$/);
  assert.equal(u.searchParams.get('redirect'), 'https://stark.test/api/shopee/callback?s=abc');
});

test('conectar troca o código por token, guarda a loja e renova token vencido', async () => {
  const { env, db } = setup(); const calls: { url: string; body?: string }[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input); calls.push({ url, body: init?.body as string | undefined });
    if (url.includes('/auth/token/get')) return Response.json({ access_token: 'A1', refresh_token: 'R1', expire_in: 14400, error: '' });
    if (url.includes('/shop/get_shop_info')) return Response.json({ shop_name: 'Loja da Ana', error: '' });
    if (url.includes('/auth/access_token/get')) return Response.json({ access_token: 'A2', refresh_token: 'R2', expire_in: 14400, error: '' });
    return Response.json({ error: 'nope' }, { status: 404 });
  }) as typeof fetch;
  try {
    assert.equal(await shopeeConnect(env, 'acc1', 'CODE', '777'), 'Loja da Ana');
    const tk = JSON.parse(calls[0].body!); assert.deepEqual([tk.code, tk.shop_id, tk.partner_id], ['CODE', 777, 1000123]);
    let c = (await shopeeConn(env, 'acc1'))!;
    assert.deepEqual([c.shop_id, c.shop_name, c.access_token], ['777', 'Loja da Ana', 'A1']);
    assert.equal(await shopeeAccess(env, 'acc1', c), 'A1', 'token válido não renova');
    db.prepare('UPDATE shopee_connections SET token_expires_at=? WHERE account_id=?').run(Date.now() + 1000, 'acc1');
    c = (await shopeeConn(env, 'acc1'))!;
    assert.equal(await shopeeAccess(env, 'acc1', c), 'A2');
    assert.equal(((await shopeeConn(env, 'acc1'))!).refresh_token, 'R2');
    globalThis.fetch = (async () => Response.json({ error: 'error_auth', message: 'invalid code' })) as typeof fetch;
    await assert.rejects(shopeeConnect(env, 'acc2', 'BAD', '1'), /error_auth/);
    assert.equal(await shopeeConn(env, 'acc2'), null);
  } finally { globalThis.fetch = real; }
});
