const enc = new TextEncoder();
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function sign(secret: string, data: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
export async function makeCookie(secret: string, value: string, maxAgeS = 60 * 60 * 24 * 30) {
  const exp = Math.floor(Date.now() / 1000) + maxAgeS;
  const payload = `${value}.${exp}`;
  return `${payload}.${await sign(secret, payload)}`;
}
export async function readCookie(secret: string, raw: string | undefined): Promise<string | null> {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  const [value, exp, sig] = parts;
  if (Number(exp) < Date.now() / 1000) return null;
  const good = await sign(secret, `${value}.${exp}`);
  if (good.length !== sig.length) return null;
  let d = 0; for (let i = 0; i < good.length; i++) d |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0 ? value : null;
}
export function getCookie(req: Request, name: string): string | undefined {
  return req.headers.get('cookie')?.split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === name)?.[1];
}
