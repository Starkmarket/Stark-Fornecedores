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

/** Largura e altura em pixels lidas do cabeçalho do arquivo (0 quando não dá para saber). */
export function dims(b: Uint8Array, type: string): number {
  const u16 = (o: number) => (b[o] << 8) | b[o + 1];
  if (type === 'image/svg+xml') return 10000;
  if (type === 'image/png' && b.length > 24) return Math.max((b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0);
  if (type === 'image/gif' && b.length > 10) return Math.max(b[6] | b[7] << 8, b[8] | b[9] << 8);
  if (type === 'image/jpeg') { let o = 2; while (o + 9 < b.length) { if (b[o] !== 0xff) { o++; continue; } const m = b[o + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return Math.max(u16(o + 5), u16(o + 7)); o += 2 + u16(o + 2); } return 0; }
  if (/icon/.test(type) && b.length > 22 && b[2] === 1) { let best = 0; const n = b[4] | b[5] << 8; for (let k = 0; k < n && 6 + k * 16 + 1 < b.length; k++) best = Math.max(best, b[6 + k * 16] || 256, b[7 + k * 16] || 256); return best; }
  if (type === 'image/webp') return 128;
  return 0;
}

/** Sites cujo ícone de página é uma foto: usa só o favicon da marca. */
const FAVICON_ONLY = /(^|\.)(magazineluiza|magalu)\.com(\.br)?$/i;

export async function findLogo(host: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  if (FAVICON_ONLY.test(host)) { const r = await get(`https://www.google.com/s2/favicons?domain=${host}&sz=256`, 4000, 'image/*'); if (!r) return null; const type = r.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? ''; return /^image\//.test(type) ? { body: await r.arrayBuffer(), type } : null; }
  const cands: string[] = [];
  const page = await get(`https://${host}/`, 4000, 'text/html');
  if (page) {
    const html = (await page.text()).slice(0, 200_000);
    cands.push(...iconLinks(html, page.url || `https://${host}/`));
  }
  cands.push(`https://${host}/apple-touch-icon.png`, `https://${host}/apple-touch-icon-precomposed.png`, `https://www.google.com/s2/favicons?domain=${host}&sz=256`, `https://${host}/favicon.ico`);
  const list = [...new Set(cands)].slice(0, 8);
  const got = await Promise.all(list.map(async (c, idx) => {
    const r = await get(c, 3500, 'image/*');
    const type = r?.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
    if (!r || !/^image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/.test(type)) return null;
    const body = await r.arrayBuffer();
    if (body.byteLength < 150 || body.byteLength > MAX) return null;
    const px = dims(new Uint8Array(body), type);
    // Logos quase nunca são JPEG (costuma ser foto); ícones grandes e vetoriais ganham.
    const score = (px || 32) * (type === 'image/jpeg' ? 0.25 : 1) - idx * 0.01;
    return { body, type, score };
  }));
  const best = got.filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score)[0];
  return best ? { body: best.body, type: best.type } : null;
}

export async function logoResponse(host: string, cache?: Cache): Promise<Response> {
  host = host.toLowerCase();
  if (!validHost(host)) return new Response('host inválido', { status: 400 });
  const key = new Request(`https://logo.stark.internal/v3/${host}`);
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
