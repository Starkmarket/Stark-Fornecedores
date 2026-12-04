import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCfg, mask, deliver } from '../src/apps.ts';

test('telegram valida token e chat', () => {
  assert.equal(typeof parseCfg('telegram', { token: 'abc', chat: '123' }), 'string');
  const c = parseCfg('telegram', { token: '123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw0', chat: '-1001234567' });
  assert.equal(typeof c, 'object');
});
test('webhooks só aceitam https público e domínio certo', () => {
  assert.equal(typeof parseCfg('discord', { url: 'https://evil.com/api/webhooks/1/x' }), 'string');
  assert.equal(typeof parseCfg('discord', { url: 'https://discord.com/api/webhooks/123/abc-DEF' }), 'object');
  assert.equal(typeof parseCfg('slack', { url: 'https://hooks.slack.com/services/T0/B0/xyz' }), 'object');
  for (const u of ['http://hooks.zapier.com/x', 'https://127.0.0.1/x', 'https://localhost/x', 'https://user:pw@hooks.zapier.com/x']) assert.equal(typeof parseCfg('zapier', { url: u }), 'string', u);
  assert.equal(typeof parseCfg('make', { url: 'https://hook.us1.make.com/abc' }), 'object');
});
test('eventos inválidos são filtrados e vazio é recusado', () => {
  assert.equal(typeof parseCfg('n8n', { url: 'https://n8n.minhaloja.com/webhook/x', events: ['nope'] }), 'string');
  const c = parseCfg('n8n', { url: 'https://n8n.minhaloja.com/webhook/x', events: ['order_new', 'nope'] });
  assert.deepEqual((c as { events: string[] }).events, ['order_new']);
});
test('mask esconde segredos', () => {
  const m = mask('telegram', { events: ['order_new'], token: '123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw0', chat: '1' });
  assert.ok(!JSON.stringify(m).includes('AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw0'));
});
test('deliver monta cada payload', async () => {
  const real = globalThis.fetch; const calls: { u: string; b: string }[] = [];
  globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => { calls.push({ u: String(u), b: String(i?.body) }); return new Response('ok'); }) as typeof fetch;
  try {
    await deliver('telegram', { events: [], token: '1:T', chat: '9' }, 'T', 'B', 'L', 'order_new');
    await deliver('zapier', { events: [], url: 'https://hooks.zapier.com/x' }, 'T', 'B', 'L', 'order_new');
    assert.match(calls[0].u, /api\.telegram\.org\/bot1:T\/sendMessage/); assert.match(calls[0].b, /"chat_id":"9"/);
    assert.equal(JSON.parse(calls[1].b).event, 'order_new');
    globalThis.fetch = (async () => new Response('x', { status: 500 })) as typeof fetch;
    await assert.rejects(deliver('slack', { events: [], url: 'https://hooks.slack.com/services/a' }, 'T', 'B', '', 'x'));
  } finally { globalThis.fetch = real; }
});
