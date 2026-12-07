import { getCookie, makeCookie, readCookie } from './session.ts';
import type { Env } from './ml.ts';

const enc = new TextEncoder();
const toHex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer)).map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h: string) => new Uint8Array(h.match(/.{2}/g)!.map((x) => parseInt(x, 16))) as Uint8Array<ArrayBuffer>;

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100_000 }, key, 256));
}
export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)) as Uint8Array<ArrayBuffer>;
  return { salt: toHex(salt), hash: await derive(password, salt) };
}
export async function checkPassword(password: string, salt: string, hash: string) {
  const h = await derive(password, fromHex(salt));
  if (h.length !== hash.length) return false;
  let d = 0; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ hash.charCodeAt(i);
  return d === 0;
}

export const COOKIE = 'sd_acct';
const attrs = 'Path=/; HttpOnly; Secure; SameSite=Lax';
export async function sessionCookie(env: Env, accountId: string) { return `${COOKIE}=${await makeCookie(env.SESSION_SECRET, accountId)}; ${attrs}; Max-Age=2592000`; }
export const clearCookie = () => `${COOKIE}=; ${attrs}; Max-Age=0`;
/** Cookie curto que liga este navegador a um cadastro ainda sem e-mail confirmado. Não dá acesso sozinho: só troca por sessão depois que o e-mail for confirmado. */
export const PENDING_VERIFY = 'sd_pv';
export async function pendingVerifyCookie(env: Env, accountId: string) { return `${PENDING_VERIFY}=${await makeCookie(env.SESSION_SECRET, `pv:${accountId}`, 86400)}; ${attrs}; Max-Age=86400`; }
export const clearPendingVerifyCookie = () => `${PENDING_VERIFY}=; ${attrs}; Max-Age=0`;
export async function accountId(req: Request, env: Env): Promise<string | null> { return readCookie(env.SESSION_SECRET, getCookie(req, COOKIE)); }

export function validCpf(raw: string): boolean {
  const d = raw.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) { let s = 0; for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i); if (((s * 10) % 11) % 10 !== Number(d[n])) return false; }
  return true;
}
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
