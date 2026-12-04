/* Busca o logotipo oficial de um site e entrega pelo próprio domínio da Stark, com cache. */
const HOST = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const BLOCKED = /(^|\.)(local|localhost|internal|lan|home|corp|test|invalid|example)$/i;
const MAX = 400_000;
const UA = 'Mozilla/5.0 (compatible; StarkBot/1.0; +https://starkdrop.online)';

export const validHost = (h: string) => h.length <= 100 && HOST.test(h) && !BLOCKED.test(h);

export async function get(url: string, ms: number, accept: string): Promise<Response | null> {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || !validHost(u.hostname)) return null;
    const r = await fetch(url, { redirect: 'follow', headers: { 'user-agent': UA, accept }, signal: AbortSignal.timeout(ms) });
    return r.ok ? r : null;
  } catch { return null; }
}

export function iconLinks(html: string, base: string): string[] {
  const out: { u: string; w: number; apple: boolean }[] = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const t = m[0];
    const rel = /\brel\s*=\s*["']([^"']*)["']/i.exec(t)?.[1]?.toLowerCase() ?? '';
    if (!/icon/.test(rel) || /mask-icon/.test(rel)) continue;
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(t)?.[1];
    if (!href) continue;
    const sz = /\bsizes\s*=\s*["'](\d+)x\d+/i.exec(t)?.[1];
    try { out.push({ u: new URL(href, base).toString(), w: sz ? +sz : 0, apple: rel.includes('apple') }); } catch { /* ignora */ }
  }
  out.sort((a, b) => Number(b.apple) - Number(a.apple) || b.w - a.w);
  return [...new Set(out.map((x) => x.u))].slice(0, 4);
}

export async function findLogo(host: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  const cands: string[] = [];
  const page = await get(`https://${host}/`, 4000, 'text/html');
  if (page) {
    const html = (await page.text()).slice(0, 200_000);
    cands.push(...iconLinks(html, page.url || `https://${host}/`));
  }
  cands.push(`https://${host}/apple-touch-icon.png`, `https://www.google.com/s2/favicons?domain=${host}&sz=128`, `https://${host}/favicon.ico`);
  for (const c of [...new Set(cands)].slice(0, 7)) {
    const r = await get(c, 3500, 'image/*');
    const type = r?.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
    if (!r || !/^image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/.test(type)) continue;
    const body = await r.arrayBuffer();
    if (body.byteLength < 150 || body.byteLength > MAX) continue;
    return { body, type };
  }
  return null;
}

export async function logoResponse(host: string, cache?: Cache): Promise<Response> {
  host = host.toLowerCase();
  if (!validHost(host)) return new Response('host inválido', { status: 400 });
  const key = new Request(`https://logo.stark.internal/${host}`);
  const hit = await cache?.match(key);
  if (hit) return hit;
  const f = await findLogo(host);
  const headers = { 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin' };
  const res = f
    ? new Response(f.body, { headers: { ...headers, 'content-type': f.type, 'cache-control': 'public, max-age=2592000, immutable' } })
    : new Response('sem logo', { status: 404, headers: { ...headers, 'cache-control': 'public, max-age=86400' } });
  await cache?.put(key, res.clone());
  return res;
}
