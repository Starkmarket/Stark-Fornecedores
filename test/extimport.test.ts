import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePrice, parseProduct, extKey } from '../src/extimport.ts';

test('parsePrice entende formatos brasileiros e americanos', () => {
  assert.equal(parsePrice('R$ 1.299,90'), 1299.9);
  assert.equal(parsePrice('129,90'), 129.9);
  assert.equal(parsePrice('1,299.90'), 1299.9);
  assert.equal(parsePrice(59), 59);
  assert.equal(parsePrice('grátis'), null);
  assert.equal(parsePrice(0), null);
});
test('lê Product do JSON-LD (Shopify/Nuvemshop)', () => {
  const html = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Product","name":"Fone &amp; Cia","description":"<p>Bom</p>","image":["//cdn.x.com/a.jpg",{"url":"https://cdn.x.com/b.jpg"}],"offers":[{"@type":"Offer","price":"89.90","priceCurrency":"BRL"}]}]}</script>';
  const p = parseProduct(html, 'https://loja.com.br/p/1')!;
  assert.equal(p.title, 'Fone & Cia'); assert.equal(p.price, 89.9); assert.equal(p.description, 'Bom');
  assert.deepEqual(p.images, ['https://cdn.x.com/a.jpg', 'https://cdn.x.com/b.jpg']);
});
test('cai para Open Graph quando não há JSON-LD', () => {
  const html = '<meta property="og:title" content="Capa de celular"><meta property="og:image" content="https://i.x.com/c.png"><meta property="product:price:amount" content="19,90">';
  const p = parseProduct(html, 'https://x.com/')!;
  assert.equal(p.title, 'Capa de celular'); assert.equal(p.price, 19.9); assert.equal(p.images[0], 'https://i.x.com/c.png');
});
test('sem preço ou nome devolve null', () => {
  assert.equal(parseProduct('<title>Loja</title>', 'https://x.com/'), null);
});
test('extKey ignora rastreio e www', async () => {
  const a = await extKey('https://www.loja.com/p/1?utm_source=x'), b = await extKey('https://loja.com/p/1/');
  assert.equal(a, b); assert.match(a, /^ext:[0-9a-f]{20}$/);
});
