import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseInfo } from '../src/supplierinfo.ts';

test('extrai whatsapp e prazo em dias', () => {
  const r = parseInfo('<a href="https://wa.me/5511999990000?text=oi">x</a><p>Envio em até 3 dias úteis</p>');
  assert.deepEqual(r, { contact: '5511999990000', lead_days: 3, source: 'site' });
});
test('horas viram dias e email é fallback', () => {
  const r = parseInfo('<a href="mailto:vendas@loja.com.br">m</a> Despacho em até 48 horas');
  assert.equal(r.contact, 'vendas@loja.com.br'); assert.equal(r.lead_days, 2);
});
test('nada encontrado', () => {
  assert.deepEqual(parseInfo('<p>olá</p>'), { contact: '', lead_days: null, source: null });
});
