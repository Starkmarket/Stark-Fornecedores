import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operations, syncItem, syncCatalog } from '../src/operations.ts';
import type { Env } from '../src/ml.ts';

function fixture(ready = 1) {
  const writes: { sql: string; args: unknown[] }[] = [];
  const env = { DB: { prepare(sql: string) { let args: unknown[] = []; return {
    bind(...values: unknown[]) { args = values; return this; },
    async first() { return { ready, access_token: 'test-token', token_expires_at: Date.now() + 100000 }; },
    async run() { writes.push({ sql, args }); return { meta: { changes: 1 } }; },
  }; } } } as unknown as Env;
  return { env, writes };
}
const row = { id: 'product-1', merchant_id: 'owner-1', source_item_id: 'MLB123', source_price: 50, published_item_id: 'MLB456', stock_sync: 0 };

test('before migration, new areas report pending configuration and catalog cron skips writes', async () => {
  const { env, writes } = fixture(0);
  const response = await operations(new Request('https://test/api/notes'), env, 'owner-1');
  assert.equal(response?.status, 503);
  assert.equal((await response!.json()).code, 'migration_pending');
  assert.equal(await operations(new Request('https://test/api/dashboard'), env, 'owner-1'), null);
  await syncCatalog(env);
  assert.equal(writes.length, 0);
});

test('rejects invalid supplier scores before writing', async () => {
  for (const stars of [0, 6, 2.5, '5', null]) {
    const { env, writes } = fixture();
    const response = await operations(new Request('https://test/api/supplier-feedback', { method: 'POST', body: JSON.stringify({ seller_id: '123', stars }) }), env, 'owner-1');
    assert.equal(response?.status, 400); assert.equal(writes.length, 0);
  }
});
test('notes and feedback are scoped to the authenticated account', async () => {
  const { env, writes } = fixture();
  const response = await operations(new Request('https://test/api/notes', { method: 'POST', body: JSON.stringify({ title: ' Pedido ', body: ' Conferir ', account_id: 'someone-else' }) }), env, 'owner-1');
  assert.equal(response?.status, 200); assert.equal(writes[0].args[1], 'owner-1'); assert.equal(writes[0].args[2], 'Pedido');
  await operations(new Request('https://test/api/notes/id-1', { method: 'DELETE' }), env, 'owner-1');
  assert.deepEqual(writes[1].args, ['id-1', 'owner-1']);
});
test('monitor reads prices without publishing stock unless opted in', async (t) => {
  const { env, writes } = fixture(); const requests: RequestInit[] = [];
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => { requests.push(init); return Response.json({ price: 65, available_quantity: 8, status: 'active' }); });
  assert.equal(await syncItem(env, row), true); assert.equal(requests.length, 1);
  assert.equal(writes[0].args[1], 65); assert.equal(writes[0].args[2], 8);
  assert.ok(writes[0].sql.includes('merchant_id=?')); assert.ok(!writes[0].sql.includes('sale_price='));
});
test('opted-in stock sync sends zero for an unavailable supplier item', async (t) => {
  const { env } = fixture(); let updated: unknown;
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    if (init.method === 'PUT') { updated = JSON.parse(String(init.body)); return Response.json({}); }
    return Response.json({ price: 65, available_quantity: 8, status: 'paused' });
  });
  assert.equal(await syncItem(env, { ...row, stock_sync: 1 }), true); assert.deepEqual(updated, { available_quantity: 0 });
});
test('upstream failure is recorded without overwriting known prices or inventory', async (t) => {
  const { env, writes } = fixture();
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  assert.equal(await syncItem(env, row), false);
  assert.equal(writes.length, 1); assert.ok(writes[0].sql.includes('sync_error=?'));
  assert.ok(!writes[0].sql.includes('source_price='));
});
