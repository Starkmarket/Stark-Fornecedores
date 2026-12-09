import type { Env } from './ml.ts';
import { safeEqual } from './applyfy.ts';

/** Serviços avulsos. Preços em centavos, definidos pelo dono. */
export const SERVICES = [
  { id: 'setup', name: 'Configuração completa', price_cents: 9790, tagline: 'A Stark deixa a loja pronta para vender', items: ['Conectamos o Mercado Livre e os apps que você usa', 'Cadastramos seus primeiros produtos com preço e margem', 'Você só confere e começa a vender'] },
  { id: 'winners', name: 'Lista de produtos vencedores', price_cents: 11990, tagline: 'Produtos em alta já com fornecedor escolhido', items: ['Curadoria feita para o seu nicho', 'Fornecedor, custo e margem de cada produto', 'Entregue em até 2 dias úteis'] },
  { id: 'consult', name: 'Consultoria de 30 minutos', tagline: 'Conversa individual com quem entende da operação', price_cents: 29790, items: ['Vídeo ou WhatsApp, no horário combinado', 'Revisão da sua loja, preços e anúncios', 'Plano de ação para as próximas vendas'] },
] as const;
export type ServiceId = (typeof SERVICES)[number]['id'];

const svcName = (v?: string) => String(v ?? '').split(',').map((k) => SERVICES.find((x) => x.id === k)?.name ?? k).join(' + ');
type E = Env & { APPLYFY_PUBLIC_KEY?: string; APPLYFY_SECRET_KEY?: string; APPLYFY_BASE?: string; ADMIN_EMAIL?: string; RESEND_API_KEY?: string; EMAIL_FROM?: string };
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Avisa a equipe por e-mail. Nunca lança erro. */
async function tellTeam(env: E, subject: string, lines: string[]): Promise<void> {
  try {
    const to = env.ADMIN_EMAIL?.trim(); if (!to || !env.RESEND_API_KEY) return;
    await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM || 'Stark <nao-responda@starkdrop.online>', to: [to], subject, text: lines.join('\n'), html: `<div style="font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6">${lines.map(esc).join('<br>')}</div>` }) });
  } catch { /* sem e-mail configurado */ }
}
async function who(env: E, id: string) { const a = await env.DB.prepare('SELECT name,email,phone FROM accounts WHERE id=?').bind(id).first<{ name: string; email: string; phone: string }>().catch(() => null); return a ? `${a.name} · ${a.email} · ${a.phone}` : id; }
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

export async function signService(env: E, orderId: string) {
  const sec = env.APPLYFY_SECRET_KEY?.trim(); if (!sec) throw new Error('APPLYFY_SECRET_KEY não configurada');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sec), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`svc:${orderId}`)));
}

async function createPix(env: E, a: { identifier: string; amount: number; name: string; client: { name: string; email: string; phone: string; document: string }; callbackUrl: string }) {
  const pub = env.APPLYFY_PUBLIC_KEY?.trim(), sec = env.APPLYFY_SECRET_KEY?.trim();
  if (!pub || !sec) throw new Error('Pagamento indisponível no momento');
  const res = await fetch(`${env.APPLYFY_BASE || 'https://app.applyfy.com.br/api/v1/gateway'}/pix/receive`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-public-key': pub, 'x-secret-key': sec },
    body: JSON.stringify({ identifier: a.identifier, amount: a.amount, client: { ...a.client, phone: a.client.phone.replace(/\D/g, ''), document: a.client.document.replace(/\D/g, '') },
      products: [{ id: a.identifier, name: a.name.slice(0, 120), quantity: 1, price: a.amount }], metadata: { provider: 'StarkFornecedores', orderId: a.identifier }, callbackUrl: a.callbackUrl, isStrictWebhookToken: true }),
  });
  const text = await res.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let d: any = null; try { d = text ? JSON.parse(text) : null; } catch { throw new Error(`Applyfy resposta inválida (${res.status})`); }
  if (!res.ok || !d?.pix?.code || !d.transactionId) { console.error('[services] pix', res.status, text.replace(/\d[\d\s-]{11,}\d/g, '[x]').slice(0, 300)); throw new Error('Não foi possível gerar o Pix agora. Tente de novo em instantes.'); }
  return { tx: String(d.transactionId), code: String(d.pix.code) };
}

const pub = (r: Record<string, unknown>) => ({ id: r.id, service: r.service, amount_cents: r.amount_cents, status: r.status, created_at: r.created_at, paid_at: r.paid_at, delivered_at: r.delivered_at, contact: r.contact ?? null, note: r.note ?? null });

/** Rotas autenticadas. `acct` é a loja ativa; `owner` é a conta principal (quem paga). */
export async function servicesApi(req: Request, env: E, p: string, acct: string, owner: string, paying: boolean): Promise<Response | null> {
  if (!p.startsWith('/api/services')) return null;
  try {
    if (p === '/api/services' && req.method === 'GET') {
      const rows = (await env.DB.prepare('SELECT * FROM service_orders WHERE account_id=? ORDER BY created_at DESC LIMIT 30').bind(owner).all()).results as Record<string, unknown>[];
      return json({ services: SERVICES, orders: rows.map(pub) });
    }
    if (p === '/api/services/buy' && req.method === 'POST') {
      if (!paying) return json({ error: 'Assine um plano para contratar serviços.', code: 'subscription' }, 402);
      const b = (await req.json().catch(() => ({}))) as { service?: string; services?: string[] };
      const ids = Array.from(new Set((Array.isArray(b.services) ? b.services : [b.service]).map(String))).filter((x) => SERVICES.some((s2) => s2.id === x)).sort();
      if (!ids.length) return json({ error: 'Escolha pelo menos um serviço' }, 400);
      const picked = SERVICES.filter((x) => ids.includes(x.id));
      const s = { id: ids.join(','), name: picked.map((x) => x.name).join(' + '), price_cents: picked.reduce((t, x) => t + x.price_cents, 0) };
      const open = await env.DB.prepare("SELECT * FROM service_orders WHERE account_id=? AND service=? AND status='pending' AND created_at>? ORDER BY created_at DESC LIMIT 1").bind(owner, s.id, Date.now() - 30 * 60_000).first<Record<string, unknown>>();
      if (open?.pix_code) return json({ order: pub(open), pix: open.pix_code });
      const a = await env.DB.prepare('SELECT name,email,phone,document FROM accounts WHERE id=?').bind(owner).first<{ name: string; email: string; phone: string; document: string }>();
      if (!a) return json({ error: 'Conta não encontrada' }, 404);
      if (String(a.document ?? '').replace(/\D/g, '').length < 11) return json({ error: 'Cadastre seu CPF ou CNPJ em Minha conta para gerar o Pix.' }, 400);
      const id = crypto.randomUUID();
      const x = await createPix(env, { identifier: id, amount: s.price_cents / 100, name: `Stark · ${s.name}`, client: a, callbackUrl: `${env.APP_URL}/api/applyfy/webhook/svc/${id}/${await signService(env, id)}` });
      await env.DB.prepare('INSERT INTO service_orders(id,account_id,service,amount_cents,status,tx_id,pix_code,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(id, owner, s.id, s.price_cents, 'pending', x.tx, x.code, Date.now()).run();
      return json({ order: { id, service: s.id, amount_cents: s.price_cents, status: 'pending', created_at: Date.now() }, pix: x.code });
    }
    if (p === '/api/services/status' && req.method === 'GET') {
      const r = await env.DB.prepare('SELECT * FROM service_orders WHERE id=? AND account_id=?').bind(new URL(req.url).searchParams.get('id') ?? '', owner).first<Record<string, unknown>>();
      return r ? json({ order: pub(r) }) : json({ error: 'Pedido não encontrado' }, 404);
    }
    if (p === '/api/services/brief' && req.method === 'POST') {
      const b = (await req.json().catch(() => ({}))) as { id?: string; contact?: string; note?: string };
      const contact = String(b.contact ?? '').trim().slice(0, 80), note = String(b.note ?? '').trim().slice(0, 600);
      if (contact.length < 8) return json({ error: 'Informe um WhatsApp ou e-mail para contato' }, 400);
      const r = await env.DB.prepare("UPDATE service_orders SET contact=?, note=? WHERE id=? AND account_id=? AND status IN ('paid','delivered')").bind(contact, note, b.id ?? '', owner).run();
      if (r.meta.changes) { const o = await env.DB.prepare('SELECT service FROM service_orders WHERE id=?').bind(b.id ?? '').first<{ service: string }>(); await tellTeam(env, 'Stark · contato do cliente', [`Serviço: ${svcName(o?.service)}`, `Cliente: ${await who(env, owner)}`, `Contato informado: ${contact}`, `Recado: ${note || '—'}`]); }
      return r.meta.changes ? json({ ok: true }) : json({ error: 'Pedido não encontrado ou ainda não pago' }, 404);
    }
  } catch (e) {
    console.error('[services]', e instanceof Error ? e.message : e);
    return json({ error: e instanceof Error && /Pix|Pagamento|indispon/.test(e.message) ? e.message : 'Serviços indisponíveis no momento. Tente de novo em instantes.' }, 503);
  }
  return null;
}

/** Aviso de pagamento da Applyfy: assinatura HMAC na URL, id da transação e valor conferem. */
export async function serviceWebhook(env: E, orderId: string, sig: string, body: Record<string, unknown> & { transaction?: Record<string, unknown> }): Promise<void> {
  if (!safeEqual(sig, await signService(env, orderId))) throw new Error('assinatura inválida');
  const status = String(body.status ?? body.transaction?.status ?? body.event ?? '');
  if (!/paid|completed|approved|confirmed/i.test(status)) return;
  const o = await env.DB.prepare('SELECT * FROM service_orders WHERE id=?').bind(orderId).first<{ status: string; tx_id: string | null; amount_cents: number }>();
  if (!o || o.status !== 'pending') return;
  const tx = String(body.transactionId ?? body.id ?? body.transaction?.id ?? body.transaction?.transactionId ?? '');
  if (tx && o.tx_id && tx !== o.tx_id) return;
  const raw = body.transaction?.originalAmount ?? body.amount ?? body.transaction?.amount;
  if (typeof raw === 'number' && Number.isFinite(raw) && Math.round(raw * 100) + 5 < o.amount_cents) return;
  const up = await env.DB.prepare("UPDATE service_orders SET status='paid', paid_at=? WHERE id=? AND status='pending'").bind(Date.now(), orderId).run();
  if (up.meta.changes) { const o2 = await env.DB.prepare('SELECT account_id,service,amount_cents FROM service_orders WHERE id=?').bind(orderId).first<{ account_id: string; service: string; amount_cents: number }>(); if (o2) await tellTeam(env, `Stark · serviço pago: ${svcName(o2.service)}`, [`Valor: R$ ${(o2.amount_cents / 100).toFixed(2).replace('.', ',')}`, `Cliente: ${await who(env, o2.account_id)}`, 'Entregue pelo admin em Serviços.']); }
}
