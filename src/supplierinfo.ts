/* Lê a página pública do fornecedor e extrai contato e prazo de envio. */
import { get, validHost } from './logo.ts';

export interface SupplierInfo { contact: string; lead_days: number | null; source: 'site' | null }

const text = (h: string) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

export function parseInfo(html: string): SupplierInfo {
  const wa = /(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?(?:[^"'\s>]*&)?phone=|whatsapp:\/\/send\?phone=)\+?(\d{10,15})/i.exec(html)?.[1];
  const mail = /mailto:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i.exec(html)?.[1];
  const t = text(html);
  const m = /(?:prazo|envio|despacho|despachamos|enviamos|entrega|postagem)[^.!?]{0,60}?(?:at[ée]\s*)?(\d{1,2})\s*(horas|h\b|dias?)/i.exec(t);
  let lead: number | null = null;
  if (m) { const n = +m[1]; lead = /^h/i.test(m[2]) ? Math.max(1, Math.ceil(n / 24)) : n; if (lead < 0 || lead > 60) lead = null; }
  const contact = wa ? wa : mail ?? '';
  return { contact, lead_days: lead, source: contact || lead != null ? 'site' : null };
}

export async function supplierInfo(host: string, cache?: Cache): Promise<Response> {
  host = host.toLowerCase();
  const h = { 'content-type': 'application/json; charset=utf-8' };
  if (!validHost(host)) return new Response(JSON.stringify({ error: 'host inválido' }), { status: 400, headers: h });
  const key = new Request(`https://info.stark.internal/${host}`);
  const hit = await cache?.match(key);
  if (hit) return hit;
  let info: SupplierInfo = { contact: '', lead_days: null, source: null };
  const r = await get(`https://${host}/`, 5000, 'text/html');
  if (r) info = parseInfo((await r.text()).slice(0, 400_000));
  const res = new Response(JSON.stringify(info), { headers: { ...h, 'cache-control': 'public, max-age=86400' } });
  await cache?.put(key, res.clone());
  return res;
}
