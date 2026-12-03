import type { Env } from './ml.ts';

const BASE = 'https://app.applyfy.com.br/api/v1/gateway';
/** Mascara sequências longas de dígitos antes de logar (nunca grava cartão). */
export const scrub = (t: string) => t.replace(/\d[\d\s-]{11,}\d/g, '[dados ocultos]');

type Client = { name: string; email: string; phone: string; document: string };
export type SubResult = { transactionId: string; status: string; webhookToken: string | null; subscriptionId: string | null; nextChargeAt: number | null; pixCode: string | null; pixExpiresAt: string | null; needThreeDs: boolean; errorDescription: string | null };

async function post(env: Env & { APPLYFY_PUBLIC_KEY?: string; APPLYFY_SECRET_KEY?: string }, path: string, body: unknown) {
  const pub = env.APPLYFY_PUBLIC_KEY?.trim(), sec = env.APPLYFY_SECRET_KEY?.trim();
  if (!pub || !sec) throw new Error('Pagamento indisponível no momento');
  const res = await fetch(`${BASE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-public-key': pub, 'x-secret-key': sec }, body: JSON.stringify(body) });
  const text = await res.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any = null; try { data = text ? JSON.parse(text) : null; } catch { throw new Error(`Applyfy resposta inválida (${res.status})`); }
  if (!res.ok || !data?.transactionId) {
    console.error('[applyfy]', path, res.status, scrub(text).slice(0, 300));
    throw new Error(typeof data?.message === 'string' && data.message ? scrub(data.message).slice(0, 160) : `Applyfy HTTP ${res.status}`);
  }
  return data;
}
function shape(d: any): SubResult { // eslint-disable-line @typescript-eslint/no-explicit-any
  return {
    transactionId: String(d.transactionId), status: String(d.status ?? 'PENDING').toUpperCase(), webhookToken: d.webhookToken ?? null,
    subscriptionId: d.subscription?.id ?? null, nextChargeAt: typeof d.subscription?.nextChargeAt === 'number' ? d.subscription.nextChargeAt : null,
    pixCode: d.pix?.code ?? null, pixExpiresAt: d.pix?.expiresAt ?? null,
    needThreeDs: Boolean(d.needThreeDs ?? d.order?.needThreeDs ?? d.details?.needThreeDs),
    errorDescription: typeof d.errorDescription === 'string' ? scrub(d.errorDescription).slice(0, 160) : null,
  };
}
const sub = (id: string, name: string, amount: number, months = 1) => ({ product: { id, name, price: amount }, subscription: { periodicityType: 'MONTHS', periodicity: months, firstChargeIn: 0 } });

export async function subscribePix(env: Env, a: { identifier: string; amount: number; planId: string; planName: string; months?: number; client: Client; callbackUrl: string; orderId: string }) {
  return shape(await post(env, '/pix/subscription', {
    identifier: a.identifier, amount: a.amount, ...sub(`plano-${a.planId}${a.months === 12 ? '-anual' : ''}`, `Stark ${a.planName}${a.months === 12 ? ' Anual' : ''}`, a.amount, a.months ?? 1),
    client: { ...a.client, phone: a.client.phone.replace(/\D/g, ''), document: a.client.document.replace(/\D/g, '') },
    metadata: { provider: 'StarkFornecedores', orderId: a.orderId }, callbackUrl: a.callbackUrl, isStrictWebhookToken: true,
  }));
}
export type Address = { country: string; zipCode: string; state: string; city: string; street: string; neighborhood: string; number: string; complement?: string };
export async function subscribeCard(env: Env, a: { identifier: string; amount: number; planId: string; planName: string; months?: number; client: Client; address: Address; card: { number: string; owner: string; expiresAt: string; cvv: string }; clientIp: string; callbackUrl: string; orderId: string }) {
  return shape(await post(env, '/card/subscription', {
    identifier: a.identifier, amount: a.amount, ...sub(`plano-${a.planId}${a.months === 12 ? '-anual' : ''}`, `Stark ${a.planName}${a.months === 12 ? ' Anual' : ''}`, a.amount, a.months ?? 1),
    clientIp: a.clientIp, card: a.card, statementDescriptor: 'STARK FORNEC',
    client: { ...a.client, phone: a.client.phone.replace(/\D/g, ''), document: a.client.document.replace(/\D/g, '') },
    address: a.address, metadata: { provider: 'StarkFornecedores', orderId: a.orderId }, callbackUrl: a.callbackUrl, isStrictWebhookToken: true,
  }));
}

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
/** Assinatura do callback: HMAC-SHA256(accountId) com a chave secreta. */
export async function signCallback(env: Env & { APPLYFY_SECRET_KEY?: string }, accountId: string) {
  const sec = env.APPLYFY_SECRET_KEY?.trim(); if (!sec) throw new Error('APPLYFY_SECRET_KEY não configurada');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sec), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`sub:${accountId}`)));
}
export const safeEqual = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
