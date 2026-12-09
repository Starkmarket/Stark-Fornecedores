import type { Env } from './ml.ts';

type SecEnv = Env & { TURNSTILE_SECRET?: string; TURNSTILE_SITE_KEY?: string };
const json = (o: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

/** Contador por janela no D1. Retorna true se ainda dentro do limite. Se a tabela não existir, libera (não derruba o site). */
export async function hit(env: Env, key: string, max: number, windowS: number): Promise<boolean> {
  const now = Date.now(), reset = now + windowS * 1000;
  try {
    const r = await env.DB.prepare(
      'INSERT INTO rate_limits (k,n,reset_at) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN reset_at<=? THEN 1 ELSE n+1 END, reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING n',
    ).bind(key, reset, now, now, reset).first<{ n: number }>();
    return (r?.n ?? 1) <= max;
  } catch { return true; }
}
export async function cleanupLimits(env: Env) {
  try { await env.DB.prepare('DELETE FROM rate_limits WHERE reset_at<?').bind(Date.now()).run(); } catch { /* tabela ausente */ }
}

const BOT_UA = /(curl|wget|python|requests|scrapy|httpclient|http-client|okhttp|java\/|libwww|go-http|node-fetch|undici|axios|postman|insomnia|headless|phantom|selenium|puppeteer|playwright|spider|crawl|scraper|httrack|aiohttp|restsharp|powershell)/i;
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
const WEBHOOK = /^\/api\/applyfy\/webhook\//;
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');

export async function turnstileOk(env: SecEnv, token: unknown, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof token !== 'string' || token.length < 10 || token.length > 2048) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }) });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch { return false; }
}

const LIMITS: Record<string, [number, number]> = {
  '/api/login': [12, 900], '/api/signup': [8, 3600], '/api/resend-verification': [5, 3600], '/api/forgot': [6, 3600], '/api/reset': [12, 3600],
  '/api/auth/google/start': [20, 600], '/api/auth/google/link': [20, 600], '/api/subscribe': [10, 3600], '/api/autopilot': [10, 3600], '/api/quiz': [20, 3600],
  '/api/questions/draft': [60, 3600], '/api/services/buy': [10, 3600], '/api/reviews/draft': [60, 3600], '/api/import': [30, 3600], '/api/store/import': [20, 3600], '/api/orders/nearest': [60, 3600], '/api/store/items': [30, 3600], '/api/suppliers': [40, 3600], '/api/account/password': [8, 3600], '/api/referral/withdraw': [6, 3600], '/api/referral/pix': [20, 3600], '/api/account/profile': [20, 3600], '/api/publish': [30, 3600],
};
const CAPTCHA = new Set(['/api/login', '/api/signup', '/api/forgot']);

/** Retorna uma Response de bloqueio ou null para seguir. Só roda em /api/*. */
export async function guard(req: Request, env: SecEnv): Promise<Response | null> {
  const url = new URL(req.url), p = url.pathname;
  if (!p.startsWith('/api/')) return null;
  const webhook = WEBHOOK.test(p), local = LOCAL.test(url.hostname);
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';

  if (!webhook && !local) {
    const ua = req.headers.get('user-agent') ?? '';
    if (ua.length < 10 || BOT_UA.test(ua)) return json({ error: 'Acesso negado' }, 403);
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !webhook) {
    const o = req.headers.get('origin');
    if (o !== url.origin && o !== new URL(env.APP_URL).origin) return json({ error: 'Origem não permitida' }, 403);
    if (req.headers.get('sec-fetch-site') === 'cross-site') return json({ error: 'Origem não permitida' }, 403);
  }
  if (req.method === 'POST' && LIMITS[p]) {
    const [max, win] = LIMITS[p];
    if (!(await hit(env, `ip:${p}:${ip}`, max, win))) return json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' }, 429, { 'retry-after': String(win) });
    if (p === '/api/login' || p === '/api/signup' || p === '/api/resend-verification' || p === '/api/forgot') {
      const b = (await req.clone().json().catch(() => ({}))) as Record<string, unknown>;
      if (typeof b.hp === 'string' && b.hp !== '') return json({ error: 'Não foi possível concluir. Recarregue a página.' }, 400);
      const em = String(b.email ?? '').trim().toLowerCase().slice(0, 120);
      if (em && !(await hit(env, `em:${p}:${await sha(em)}`, p === '/api/login' ? 8 : 5, p === '/api/login' ? 900 : 3600)))
        return json({ error: 'Muitas tentativas para este e-mail. Aguarde alguns minutos.' }, 429, { 'retry-after': '900' });
      if (CAPTCHA.has(p) && !b.google && !(await turnstileOk(env, b.cf, ip))) return json({ error: 'Confirme que você não é um robô e tente de novo.', code: 'captcha' }, 400);
    }
  }
  return null;
}

/** Config pública do anti-bot (a chave do site é pública por natureza). */
export const securityConfig = (env: SecEnv) => json({ turnstile: env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY ? env.TURNSTILE_SITE_KEY : null });
