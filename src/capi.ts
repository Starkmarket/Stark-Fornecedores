import type { Env } from './ml.ts';
import { planById, priceFor } from './plans.ts';

/* Meta Conversions API (envio pelo servidor). Só roda se o segredo META_CAPI_TOKEN existir. */
const PIXEL_ID = '1124373093927962';

async function sha(v: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Guarda fbp/fbc/ip/ua do navegador para o envio do servidor (sem migração: usa platform_settings). */
export async function saveFbCtx(env: Env, acct: string, c: { fbp?: string; fbc?: string; ip?: string; ua?: string }): Promise<void> {
  const v = JSON.stringify({ fbp: String(c.fbp ?? '').slice(0, 120), fbc: String(c.fbc ?? '').slice(0, 200), ip: String(c.ip ?? '').slice(0, 64), ua: String(c.ua ?? '').slice(0, 300) });
  try { await env.DB.prepare('INSERT INTO platform_settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(`fb:${acct}`, v).run(); } catch { /* tabela ausente */ }
}

/** Id do primeiro Purchase da conta: igual no navegador e no servidor, para o Meta deduplicar. */
export const firstPurchaseId = (acct: string) => `pur_${acct}`;

export async function capiPurchase(env: Env, acct: string, planId: string, cycle: 'month' | 'year', eventId: string): Promise<void> {
  const token = env.META_CAPI_TOKEN;
  if (!token) return;
  try {
    const plan = planById(planId); if (!plan) return;
    const a = await env.DB.prepare('SELECT email,phone,name FROM accounts WHERE id=?').bind(acct).first<{ email: string; phone: string | null; name: string | null }>();
    if (!a) return;
    const row = await env.DB.prepare('SELECT v FROM platform_settings WHERE k=?').bind(`fb:${acct}`).first<{ v: string }>().catch(() => null);
    const f = row ? (JSON.parse(row.v) as { fbp?: string; fbc?: string; ip?: string; ua?: string }) : {};
    const phone = String(a.phone ?? '').replace(/\D/g, '');
    const first = String(a.name ?? '').trim().split(/\s+/)[0]?.toLowerCase();
    const user: Record<string, unknown> = { em: [await sha(a.email.trim().toLowerCase())], external_id: [await sha(acct)] };
    if (phone) user.ph = [await sha(phone.length <= 11 ? `55${phone}` : phone)];
    if (first) user.fn = [await sha(first)];
    if (f.fbp) user.fbp = f.fbp; if (f.fbc) user.fbc = f.fbc; if (f.ip) user.client_ip_address = f.ip; if (f.ua) user.client_user_agent = f.ua;
    const body = { data: [{ event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: eventId, action_source: 'website', event_source_url: `${env.APP_URL}/comecar/`, user_data: user,
      custom_data: { currency: 'BRL', value: priceFor(plan, cycle) / 100, content_name: `${plan.name} ${cycle === 'year' ? 'anual' : 'mensal'}`, content_ids: [plan.id], content_type: 'product' } }] };
    await fetch(`https://graph.facebook.com/v21.0/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch (e) { console.error('[capi]', e instanceof Error ? e.message : e); }
}
