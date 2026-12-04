import type { Env } from './ml.ts';

/**
 * Shopee Open Platform v2. Ativa quando SHOPEE_PARTNER_ID e SHOPEE_PARTNER_KEY existem (wrangler secret).
 * SHOPEE_HOST é opcional (padrão https://partner.shopeemobile.com; use https://openplatform.shopee.com.br se o app for do Brasil).
 */
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
export const shopeeConfigured = (env: Env) => Boolean(env.SHOPEE_PARTNER_ID && env.SHOPEE_PARTNER_KEY);
const host = (env: Env) => (env.SHOPEE_HOST || 'https://partner.shopeemobile.com').replace(/\/+$/, '');

/** sign = HMAC-SHA256(partner_key, partner_id + path + timestamp [+ access_token + shop_id]) em hexadecimal. */
export async function shopeeSign(env: Env, path: string, ts: number, token = '', shopId = '') {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(env.SHOPEE_PARTNER_KEY)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(`${env.SHOPEE_PARTNER_ID}${path}${ts}${token}${shopId}`)));
}

export async function shopeeAuthUrl(env: Env, state: string) {
  const path = '/api/v2/shop/auth_partner', ts = Math.floor(Date.now() / 1000);
  const q = new URLSearchParams({ partner_id: String(env.SHOPEE_PARTNER_ID), timestamp: String(ts), sign: await shopeeSign(env, path, ts), redirect: `${env.APP_URL}/api/shopee/callback?s=${state}` });
  return `${host(env)}${path}?${q}`;
}

type Tok = { access_token?: string; refresh_token?: string; expire_in?: number; error?: string; message?: string };
async function tokenCall(env: Env, path: string, body: Record<string, unknown>): Promise<Required<Pick<Tok, 'access_token' | 'refresh_token' | 'expire_in'>>> {
  const ts = Math.floor(Date.now() / 1000);
  const q = new URLSearchParams({ partner_id: String(env.SHOPEE_PARTNER_ID), timestamp: String(ts), sign: await shopeeSign(env, path, ts) });
  const r = await fetch(`${host(env)}${path}?${q}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, partner_id: Number(env.SHOPEE_PARTNER_ID) }) });
  const j = (await r.json().catch(() => ({}))) as Tok;
  if (!r.ok || j.error || !j.access_token || !j.refresh_token) throw new Error(`Shopee ${path}: ${j.error || r.status} ${j.message ?? ''}`.trim());
  return { access_token: j.access_token, refresh_token: j.refresh_token, expire_in: Number(j.expire_in ?? 14400) };
}
export const shopeeExchange = (env: Env, code: string, shopId: string) => tokenCall(env, '/api/v2/auth/token/get', { code, shop_id: Number(shopId) });
const shopeeRefresh = (env: Env, refresh: string, shopId: string) => tokenCall(env, '/api/v2/auth/access_token/get', { refresh_token: refresh, shop_id: Number(shopId) });

type Conn = { shop_id: string; shop_name: string | null; access_token: string; refresh_token: string; token_expires_at: number };
export async function shopeeConn(env: Env, acct: string): Promise<Conn | null> {
  try { return await env.DB.prepare('SELECT shop_id,shop_name,access_token,refresh_token,token_expires_at FROM shopee_connections WHERE account_id=?').bind(acct).first<Conn>(); } catch { return null; }
}
/** Token de acesso válido (renova 2 minutos antes de vencer). */
export async function shopeeAccess(env: Env, acct: string, c: Conn): Promise<string> {
  if (c.token_expires_at - Date.now() > 120_000) return c.access_token;
  const t = await shopeeRefresh(env, c.refresh_token, c.shop_id);
  const exp = Date.now() + t.expire_in * 1000;
  await env.DB.prepare('UPDATE shopee_connections SET access_token=?, refresh_token=?, token_expires_at=? WHERE account_id=?').bind(t.access_token, t.refresh_token, exp, acct).run();
  c.access_token = t.access_token; c.refresh_token = t.refresh_token; c.token_expires_at = exp;
  return t.access_token;
}
/** GET assinado em uma API de loja (shop API). */
export async function shopeeGet<T>(env: Env, acct: string, c: Conn, path: string, params: Record<string, string> = {}): Promise<T> {
  const token = await shopeeAccess(env, acct, c), ts = Math.floor(Date.now() / 1000);
  const q = new URLSearchParams({ ...params, partner_id: String(env.SHOPEE_PARTNER_ID), timestamp: String(ts), access_token: token, shop_id: c.shop_id, sign: await shopeeSign(env, path, ts, token, c.shop_id) });
  const r = await fetch(`${host(env)}${path}?${q}`);
  const j = (await r.json().catch(() => ({}))) as T & { error?: string; message?: string };
  if (!r.ok || j.error) throw new Error(`Shopee ${path}: ${j.error || r.status} ${j.message ?? ''}`.trim());
  return j;
}

/** Guarda a loja depois da autorização. Retorna o nome da loja (se a Shopee informar). */
export async function shopeeConnect(env: Env, acct: string, code: string, shopId: string): Promise<string | null> {
  const t = await shopeeExchange(env, code, shopId), now = Date.now();
  await env.DB.prepare(`INSERT INTO shopee_connections (account_id,shop_id,shop_name,access_token,refresh_token,token_expires_at,created_at) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(account_id) DO UPDATE SET shop_id=excluded.shop_id, access_token=excluded.access_token, refresh_token=excluded.refresh_token, token_expires_at=excluded.token_expires_at`)
    .bind(acct, shopId, null, t.access_token, t.refresh_token, now + t.expire_in * 1000, now).run();
  let name: string | null = null;
  try {
    const c = (await shopeeConn(env, acct))!;
    const info = await shopeeGet<{ shop_name?: string }>(env, acct, c, '/api/v2/shop/get_shop_info');
    name = info.shop_name ? String(info.shop_name).slice(0, 80) : null;
    if (name) await env.DB.prepare('UPDATE shopee_connections SET shop_name=? WHERE account_id=?').bind(name, acct).run();
  } catch { /* nome é opcional */ }
  return name;
}
