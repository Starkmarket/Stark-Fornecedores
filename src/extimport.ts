/* Importa um produto de qualquer loja pública lendo os dados estruturados da página. */
import { validHost } from './logo.ts';

export interface ExtProduct { title: string; price: number; images: string[]; description: string }

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const dec = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();
const clean = (s: unknown, max: number) => dec(String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).slice(0, max);

export function parsePrice(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null;
  let s = String(v ?? '').replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
}

function imgs(v: unknown, base: string): string[] {
  const out: string[] = [];
  const add = (x: unknown) => { if (typeof x === 'string') { try { const u = new URL(x, base); if (u.protocol === 'https:' || u.protocol === 'http:') out.push(u.protocol === 'http:' ? 'https:' + u.href.slice(5) : u.href); } catch { /* ignora */ } } else if (x && typeof x === 'object') add((x as { url?: unknown; contentUrl?: unknown }).url ?? (x as { contentUrl?: unknown }).contentUrl); };
  if (Array.isArray(v)) v.forEach(add); else add(v);
  return out;
}

function findProduct(node: unknown, hit: Record<string, unknown>[]) {
  if (Array.isArray(node)) { node.forEach((n) => findProduct(n, hit)); return; }
  if (!node || typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  const t = o['@type'];
  if (t === 'Product' || (Array.isArray(t) && t.includes('Product'))) hit.push(o);
  if (o['@graph']) findProduct(o['@graph'], hit);
  if (o.mainEntity) findProduct(o.mainEntity, hit);
}

function offerPrice(offers: unknown): number | null {
  const list = Array.isArray(offers) ? offers : offers ? [offers] : [];
  for (const o of list as Record<string, unknown>[]) {
    const spec = o.priceSpecification as Record<string, unknown> | Record<string, unknown>[] | undefined;
    const p = parsePrice(o.price) ?? parsePrice(o.lowPrice) ?? parsePrice(Array.isArray(spec) ? spec[0]?.price : spec?.price) ?? (o.offers ? offerPrice(o.offers) : null);
    if (p) return p;
  }
  return null;
}

const meta = (html: string, key: string): string => {
  const re = new RegExp(`<meta\\b[^>]*(?:property|name|itemprop)\\s*=\\s*["']${key}["'][^>]*>`, 'i');
  const tag = re.exec(html)?.[0]; if (!tag) return '';
  return dec(/\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.slice(1).find(Boolean) ?? '');
};

export function parseProduct(html: string, pageUrl: string): ExtProduct | null {
  let title = '', price: number | null = null, description = '', images: string[] = [];
  const hit: Record<string, unknown>[] = [];
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { findProduct(JSON.parse(m[1].trim()), hit); } catch { /* json inválido */ }
  }
  for (const p of hit) {
    const pr = offerPrice(p.offers);
    if (!title && p.name) title = clean(p.name, 150);
    if (!price && pr) price = pr;
    if (!description && p.description) description = clean(p.description, 2000);
    if (!images.length) images = imgs(p.image, pageUrl);
    if (title && price) break;
  }
  if (!title) title = clean(meta(html, 'og:title') || meta(html, 'twitter:title') || /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1], 150);
  if (!price) price = parsePrice(meta(html, 'product:price:amount') || meta(html, 'og:price:amount') || meta(html, 'price'));
  if (!description) description = clean(meta(html, 'og:description') || meta(html, 'description'), 2000);
  if (!images.length) images = imgs(meta(html, 'og:image') || meta(html, 'twitter:image'), pageUrl);
  if (!title || !price) return null;
  return { title, price, images: [...new Set(images)].slice(0, 6), description };
}

export async function fetchProduct(rawUrl: string): Promise<ExtProduct> {
  let u: URL; try { u = new URL(rawUrl.trim()); } catch { throw new Error('Link inválido.'); }
  if (u.protocol !== 'https:' || !validHost(u.hostname) || u.username || u.password) throw new Error('Use um link https de uma loja pública.');
  let res: Response;
  try { res = await fetch(u.href, { redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'pt-BR,pt;q=0.9' }, signal: AbortSignal.timeout(8000) }); }
  catch { throw new Error('Não foi possível abrir esse link. Preencha os dados manualmente.'); }
  if (!res.ok) throw new Error(`A loja não deixou ler a página (${res.status}). Preencha os dados manualmente.`);
  const p = parseProduct((await res.text()).slice(0, 1_500_000), res.url || u.href);
  if (!p) throw new Error('Não encontramos nome e preço nessa página. Preencha os dados manualmente.');
  return p;
}

/** Chave estável do produto (sem parâmetros de rastreio) para não importar duas vezes. */
export async function extKey(rawUrl: string): Promise<string> {
  const u = new URL(rawUrl); const k = `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}`.toLowerCase();
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)));
  return 'ext:' + [...h.slice(0, 10)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
