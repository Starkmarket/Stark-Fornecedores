const API = 'https://api.mercadolibre.com';
const AUTH = 'https://auth.mercadolivre.com.br/authorization';

export type Env = {
  DB: D1Database; ASSETS: Fetcher; APP_URL: string;
  ML_CLIENT_ID: string; ML_CLIENT_SECRET: string; SESSION_SECRET: string;
  RESEND_API_KEY?: string; EMAIL_FROM?: string; GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string;
  APPLYFY_PUBLIC_KEY?: string; APPLYFY_SECRET_KEY?: string; ANTHROPIC_API_KEY?: string; ANTHROPIC_MODEL?: string;
  META_CAPI_TOKEN?: string; TURNSTILE_SECRET?: string; TURNSTILE_SITE_KEY?: string;
  SHOPEE_PARTNER_ID?: string; SHOPEE_PARTNER_KEY?: string; SHOPEE_HOST?: string;
};

export type Tokens = { access_token: string; refresh_token?: string; expires_in: number; user_id?: number };

export function authUrl(env: Env, state: string): string {
  const q = new URLSearchParams({ response_type: 'code', client_id: env.ML_CLIENT_ID, redirect_uri: `${env.APP_URL}/api/ml/callback`, state });
  return `${AUTH}?${q}`;
}

async function tokenRequest(env: Env, body: Record<string, string>): Promise<Tokens> {
  const res = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ client_id: env.ML_CLIENT_ID, client_secret: env.ML_CLIENT_SECRET, ...body }),
  });
  const data = (await res.json().catch(() => ({}))) as Tokens & { message?: string };
  if (!res.ok || !data.access_token) throw new Error(`ML oauth ${res.status}: ${data.message ?? 'sem token'}`);
  return data;
}
export const exchangeCode = (env: Env, code: string) => tokenRequest(env, { grant_type: 'authorization_code', code, redirect_uri: `${env.APP_URL}/api/ml/callback` });
export const refresh = (env: Env, refreshToken: string) => tokenRequest(env, { grant_type: 'refresh_token', refresh_token: refreshToken });
export const appToken = (env: Env) => tokenRequest(env, { grant_type: 'client_credentials' });

export async function mlGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' } });
  if (!res.ok) throw new Error(`ML GET ${path.split('?')[0]} ${res.status}`);
  return (await res.json()) as T;
}

export async function mlPost<T>(path: string, token: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string; cause?: unknown };
  if (!res.ok) throw new Error(`ML POST ${path} ${res.status}: ${data.message ?? ''} ${JSON.stringify(data.cause ?? '').slice(0, 300)}`);
  return data;
}

/** Token válido da conta conectada: renova 60s antes de expirar. */
export async function merchantToken(env: Env, accountId: string): Promise<string> {
  const m = await env.DB.prepare('SELECT access_token, refresh_token, token_expires_at FROM ml_connections WHERE account_id=?').bind(accountId).first<{ access_token: string; refresh_token: string; token_expires_at: number }>();
  if (!m) throw new Error('Conecte sua conta do Mercado Livre');
  if (m.token_expires_at - 60_000 > Date.now()) return m.access_token;
  const t = await refresh(env, m.refresh_token);
  await env.DB.prepare('UPDATE ml_connections SET access_token=?, refresh_token=?, token_expires_at=? WHERE account_id=?')
    .bind(t.access_token, t.refresh_token ?? m.refresh_token, Date.now() + t.expires_in * 1000, accountId).run();
  return t.access_token;
}
