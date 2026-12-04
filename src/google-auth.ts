import { trackDevice } from './device.ts';
import type { Env } from './ml.ts';
import { getCookie, makeCookie, readCookie } from './session.ts';
import { accountId, sessionCookie, validEmail } from './auth.ts';

const FLOW = '__Host-stark_google_flow';
export const GOOGLE_PENDING = '__Host-stark_google_pending';
const attributes = 'Path=/; HttpOnly; Secure; SameSite=Lax';
const encode = (value: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(value)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (value: string) => JSON.parse(decodeURIComponent(escape(atob(value.replace(/-/g, '+').replace(/_/g, '/')))));
export const clearGooglePending = () => `${GOOGLE_PENDING}=; ${attributes}; Max-Age=0`;
export type GoogleProfile = { sub: string; email: string; name: string };

async function cookieData(req: Request, env: Env, key: string) {
  try {
    const value = await readCookie(env.SESSION_SECRET, getCookie(req, key));
    return value ? decode(value) : null;
  } catch { return null; }
}
export async function pendingGoogle(req: Request, env: Env): Promise<GoogleProfile | null> {
  const data = await cookieData(req, env, GOOGLE_PENDING);
  return data && typeof data.sub === 'string' && typeof data.email === 'string' && validEmail(data.email) && typeof data.name === 'string' ? data : null;
}
function redirect(env: Env, path: string, cookies: string[] = []) {
  const headers = new Headers({ location: new URL(path, env.APP_URL).href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  for (const value of cookies) headers.append('set-cookie', value);
  return new Response(null, { status: 303, headers });
}
export async function googleAuth(req: Request, env: Env): Promise<Response | null> {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/auth/google/')) return null;
  if (req.method !== 'GET') return new Response(null, { status: 405 });
  const enabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  if (url.pathname === '/api/auth/google/status') {
    const profile = await pendingGoogle(req, env);
    return Response.json({ enabled, profile: profile ? { name: profile.name, email: profile.email } : null }, { headers: { 'cache-control': 'no-store' } });
  }
  const linking = url.pathname === '/api/auth/google/link';
  if (!enabled) return redirect(env, linking ? '/painel/?google_error=unavailable#conta' : '/comecar/?google_error=unavailable');
  let linkAcct: string | null = null;
  if (linking) { linkAcct = await accountId(req, env); if (!linkAcct) return redirect(env, '/comecar/'); }
  const callback = `${new URL(env.APP_URL).origin}/api/auth/google/callback`;
  if (url.pathname === '/api/auth/google/start' || linking) {
    const state = crypto.randomUUID();
    const verifier = crypto.randomUUID() + crypto.randomUUID();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const challenge = btoa(String.fromCharCode(...digest)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const query = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID!, redirect_uri: callback, response_type: 'code', scope: 'openid email profile', state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' });
    const cookie = await makeCookie(env.SESSION_SECRET, encode(linkAcct ? { state, verifier, link: linkAcct } : { state, verifier }), 600);
    return redirect(env, `https://accounts.google.com/o/oauth2/v2/auth?${query}`, [`${FLOW}=${cookie}; ${attributes}; Max-Age=600`, clearGooglePending()]);
  }
  if (url.pathname !== '/api/auth/google/callback') return new Response(null, { status: 404 });
  const clearFlow = `${FLOW}=; ${attributes}; Max-Age=0`;
  const flow = await cookieData(req, env, FLOW);
  const linkTo = flow && typeof flow.link === 'string' ? flow.link : null;
  const fail = (reason: string) => linkTo ? redirect(env, `/painel/?google_error=${reason}#conta`, [clearFlow]) : redirect(env, `/comecar/?google_error=${reason}`, [clearFlow, clearGooglePending()]);
  if (!flow || !url.searchParams.get('state') || flow.state !== url.searchParams.get('state')) return fail('expired');
  if (url.searchParams.has('error')) return fail('canceled');
  const code = url.searchParams.get('code');
  if (!code || typeof flow.verifier !== 'string') return fail('expired');
  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID!, client_secret: env.GOOGLE_CLIENT_SECRET!, code, code_verifier: flow.verifier, grant_type: 'authorization_code', redirect_uri: callback }),
    });
    const token = await tokenResponse.json() as { access_token?: string; token_type?: string };
    if (!tokenResponse.ok || !token.access_token || token.token_type?.toLowerCase() !== 'bearer') return fail('failed');
    // Identity is read directly from Google's HTTPS UserInfo endpoint. No client-supplied identity or unverified JWT is trusted.
    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${token.access_token}` } });
    const profile = await profileResponse.json() as { sub?: string; email?: string; email_verified?: boolean; name?: string };
    if (!profileResponse.ok || !profile.sub || profile.email_verified !== true || !profile.email || !validEmail(profile.email)) return fail('unverified');
    const existing = await env.DB.prepare('SELECT account_id FROM google_identities WHERE google_sub=?').bind(profile.sub).first<{ account_id: string }>();
    if (linkTo) {
      if ((await accountId(req, env)) !== linkTo) return fail('expired');
      if (existing && existing.account_id !== linkTo) return fail('inuse');
      if (!existing) {
        const acc = await env.DB.prepare('SELECT email FROM accounts WHERE id=?').bind(linkTo).first<{ email: string }>();
        if (!acc || acc.email.toLowerCase() !== profile.email.toLowerCase()) return fail('mismatch');
        const has = await env.DB.prepare('SELECT 1 x FROM google_identities WHERE account_id=?').bind(linkTo).first();
        if (has) return fail('inuse');
        await env.DB.prepare('INSERT INTO google_identities (google_sub,account_id,created_at) VALUES (?,?,?)').bind(profile.sub, linkTo, Date.now()).run();
      }
      return redirect(env, '/painel/?google=linked#conta', [clearFlow]);
    }
    if (existing) await trackDevice(env, req, existing.account_id);
    if (existing) return redirect(env, '/comecar/?google=connected', [clearFlow, clearGooglePending(), await sessionCookie(env, existing.account_id)]);
    const email = profile.email.toLowerCase();
    // Do not silently merge a password account on the basis of matching email.
    if (await env.DB.prepare('SELECT id FROM accounts WHERE email=?').bind(email).first()) return fail('existing');
    const pending = await makeCookie(env.SESSION_SECRET, encode({ sub: profile.sub, email, name: String(profile.name || '').slice(0, 150) }), 600);
    return redirect(env, '/comecar/?google=connected', [clearFlow, `${GOOGLE_PENDING}=${pending}; ${attributes}; Max-Age=600`]);
  } catch { return fail('failed'); }
}
