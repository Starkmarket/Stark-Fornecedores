/* Aplicativos de alerta: o lojista conecta um canal e recebe os avisos da Stark nele. */
import type { Env } from './ml.ts';
import { validHost } from './logo.ts';

const json = (data: unknown, status = 200) => Response.json(data, { status });

export const EVENTS: Record<string, string> = {
  order_new: 'Pedido novo', order_delivered: 'Pedido entregue', order_problem: 'Problema em pedido',
  cost_up: 'Custo subiu', out_of_stock: 'Produto sem estoque', ml_expired: 'Conexão expirada',
};
export type AppId = 'telegram' | 'discord' | 'slack' | 'zapier' | 'make' | 'n8n';
export interface AppCfg { events: string[]; token?: string; chat?: string; url?: string }
const KIND: Record<AppId, 'telegram' | 'discord' | 'slack' | 'hook'> = { telegram: 'telegram', discord: 'discord', slack: 'slack', zapier: 'hook', make: 'hook', n8n: 'hook' };
export const isApp = (a: string): a is AppId => a in KIND;

function hookUrl(raw: string, re?: RegExp): string | null {
  try { const u = new URL(raw.trim()); if (u.protocol !== 'https:' || !validHost(u.hostname) || u.username || u.password) return null; if (re && !re.test(u.href)) return null; return u.href.slice(0, 500); } catch { return null; }
}

export function parseCfg(app: AppId, b: Record<string, unknown>): AppCfg | string {
  const events = Array.isArray(b.events) ? (b.events as unknown[]).map(String).filter((e) => e in EVENTS) : Object.keys(EVENTS);
  if (!events.length) return 'Escolha pelo menos um aviso para receber.';
  const k = KIND[app];
  if (k === 'telegram') {
    const token = String(b.token ?? '').trim(), chat = String(b.chat ?? '').trim();
    if (!/^\d{6,12}:[\w-]{30,60}$/.test(token)) return 'Token do bot inválido. Copie o token completo do @BotFather.';
    if (!/^(-?\d{5,20}|@[A-Za-z]\w{4,31})$/.test(chat)) return 'ID do chat inválido. Use o número do chat ou @canal.';
    return { events, token, chat };
  }
  const url = k === 'discord' ? hookUrl(String(b.url ?? ''), /^https:\/\/(?:ptb\.|canary\.)?(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+/)
    : k === 'slack' ? hookUrl(String(b.url ?? ''), /^https:\/\/hooks\.slack\.com\/services\/[\w/-]+/) : hookUrl(String(b.url ?? ''));
  if (!url) return k === 'hook' ? 'Informe uma URL https pública do webhook.' : k === 'discord' ? 'URL do webhook do Discord inválida.' : 'URL do webhook do Slack inválida.';
  return { events, url };
}

export function mask(app: AppId, c: AppCfg) {
  const m = (s: string) => (s.length > 10 ? s.slice(0, 6) + '…' + s.slice(-4) : '••••');
  return { events: c.events, token: c.token ? m(c.token) : undefined, chat: c.chat, url: c.url ? m(c.url) : undefined, app };
}

export async function deliver(app: AppId, c: AppCfg, title: string, body: string, link: string, event: string): Promise<void> {
  const k = KIND[app];
  const text = `${title}\n${body}${link ? `\n${link}` : ''}`;
  let res: Response;
  const sig = AbortSignal.timeout(6000);
  if (k === 'telegram') res = await fetch(`https://api.telegram.org/bot${c.token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: c.chat, text, disable_web_page_preview: true }), signal: sig });
  else if (k === 'discord') res = await fetch(c.url!, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Stark', content: `**${title}**\n${body}${link ? `\n${link}` : ''}`.slice(0, 1900) }), signal: sig });
  else if (k === 'slack') res = await fetch(c.url!, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: `*${title}*\n${body}${link ? `\n${link}` : ''}` }), signal: sig });
  else res = await fetch(c.url!, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'stark', event, title, body, link, at: new Date().toISOString() }), signal: sig });
  if (!res.ok) throw new Error(`o serviço respondeu ${res.status}`);
}

async function ready(env: Env) { return !!(await env.DB.prepare("SELECT 1 ok FROM sqlite_master WHERE type='table' AND name='app_connections'").first()); }

/** Envia o aviso a todos os apps conectados que escolheram esse tipo de evento. Nunca lança erro. */
export async function pushApps(env: Env, acct: string, event: string, n: { title: string; body: string; link: string } | null): Promise<void> {
  if (!n || !(event in EVENTS)) return;
  try {
    if (!(await ready(env))) return;
    const rows = (await env.DB.prepare('SELECT app,config FROM app_connections WHERE account_id=?').bind(acct).all<{ app: string; config: string }>()).results;
    const link = n.link.startsWith('#') ? `${env.APP_URL}/painel/${n.link}` : n.link;
    await Promise.allSettled(rows.map(async (r) => {
      if (!isApp(r.app)) return;
      const c = JSON.parse(r.config) as AppCfg;
      if (!c.events.includes(event)) return;
      await deliver(r.app, c, n.title, n.body, link, event);
    }));
  } catch (e) { console.error('[apps]', e instanceof Error ? e.message : e); }
}

export async function appIds(env: Env, acct: string): Promise<string[]> {
  try { if (!(await ready(env))) return []; return (await env.DB.prepare('SELECT app FROM app_connections WHERE account_id=?').bind(acct).all<{ app: string }>()).results.map((r) => r.app); } catch { return []; }
}

export async function appsRoute(req: Request, env: Env, acct: string, p: string): Promise<Response | null> {
  if (!p.startsWith('/api/apps')) return null;
  if (!(await ready(env))) return json({ error: 'Esta área aguarda a configuração do banco de dados.', code: 'migration_pending' }, 503);
  const parts = p.split('/').filter(Boolean); // api, apps, :app, test?
  if (parts.length === 2 && req.method === 'GET') {
    const rows = (await env.DB.prepare('SELECT app,config,created_at FROM app_connections WHERE account_id=?').bind(acct).all<{ app: string; config: string; created_at: number }>()).results;
    return json({ items: rows.filter((r) => isApp(r.app)).map((r) => ({ ...mask(r.app as AppId, JSON.parse(r.config) as AppCfg), created_at: r.created_at })), events: EVENTS });
  }
  const app = parts[2] ?? '';
  if (!isApp(app)) return json({ error: 'Aplicativo não encontrado' }, 404);
  if (parts.length === 3 && req.method === 'POST') {
    let b: Record<string, unknown>; try { b = (await req.json()) as Record<string, unknown>; } catch { return json({ error: 'Pedido inválido' }, 400); }
    const old = await env.DB.prepare('SELECT config FROM app_connections WHERE account_id=? AND app=?').bind(acct, app).first<{ config: string }>();
    if (old) { const o = JSON.parse(old.config) as AppCfg; if (!String(b.token ?? '').trim() && o.token) b.token = o.token; if (!String(b.url ?? '').trim() && o.url) b.url = o.url; if (!String(b.chat ?? '').trim() && o.chat) b.chat = o.chat; }
    const c = parseCfg(app, b); if (typeof c === 'string') return json({ error: c }, 400);
    await env.DB.prepare('INSERT INTO app_connections(account_id,app,config,created_at) VALUES (?,?,?,?) ON CONFLICT(account_id,app) DO UPDATE SET config=excluded.config').bind(acct, app, JSON.stringify(c), Date.now()).run();
    return json({ ok: true, app: mask(app, c) });
  }
  if (parts.length === 4 && parts[3] === 'test' && req.method === 'POST') {
    const row = await env.DB.prepare('SELECT config FROM app_connections WHERE account_id=? AND app=?').bind(acct, app).first<{ config: string }>();
    if (!row) return json({ error: 'Conecte o aplicativo primeiro.' }, 404);
    try { await deliver(app, JSON.parse(row.config) as AppCfg, 'Teste da Stark', 'Tudo certo! Você vai receber aqui os avisos de pedidos, estoque e custos.', `${env.APP_URL}/painel/#integracoes-${app}`, 'test'); return json({ ok: true }); }
    catch (e) { return json({ error: `Não foi possível enviar: ${e instanceof Error ? e.message : 'falha na conexão'}` }, 502); }
  }
  if (parts.length === 3 && req.method === 'DELETE') { await env.DB.prepare('DELETE FROM app_connections WHERE account_id=? AND app=?').bind(acct, app).run(); return json({ ok: true }); }
  return json({ error: 'Não encontrado' }, 404);
}
