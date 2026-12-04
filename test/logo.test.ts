import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validHost, iconLinks, logoResponse } from '../src/logo.ts';

test('validHost bloqueia IP, localhost e domínios internos', () => {
  for (const h of ['127.0.0.1', 'localhost', 'a.local', 'x.internal', '10.0.0.1', 'a b.com', '', 'http://x.com']) assert.equal(validHost(h), false, h);
  for (const h of ['hayamax.com.br', 'www.kaisan.com.br', 'shopee.com.br']) assert.equal(validHost(h), true, h);
});

test('iconLinks prefere apple-touch-icon e maiores', () => {
  const html = '<link rel="icon" href="/f.ico"><link rel="apple-touch-icon" sizes="180x180" href="/a.png"><link rel="icon" sizes="32x32" href="/i32.png">';
  assert.deepEqual(iconLinks(html, 'https://x.com.br/'), ['https://x.com.br/a.png', 'https://x.com.br/i32.png', 'https://x.com.br/f.ico']);
});

test('logoResponse usa o primeiro ícone válido e devolve cabeçalhos seguros', async () => {
  const png = new Uint8Array(300).fill(7);
  const real = globalThis.fetch;
  globalThis.fetch = (async (u: string | URL | Request) => {
    const url = String(u);
    if (url === 'https://loja.com.br/') return new Response('<link rel="apple-touch-icon" href="/logo.png">', { headers: { 'content-type': 'text/html' } });
    if (url === 'https://loja.com.br/logo.png') return new Response(png, { headers: { 'content-type': 'image/png' } });
    return new Response('nope', { status: 404 });
  }) as typeof fetch;
  try {
    const r = await logoResponse('loja.com.br');
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'image/png');
    assert.match(r.headers.get('cache-control') ?? '', /max-age=2592000/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal((await r.arrayBuffer()).byteLength, 300);
    const none = await logoResponse('semlogo.com.br');
    assert.equal(none.status, 404);
    assert.equal((await logoResponse('127.0.0.1')).status, 400);
  } finally { globalThis.fetch = real; }
});
