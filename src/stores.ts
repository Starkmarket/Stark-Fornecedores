import type { Env } from './ml.ts';
import { storeLimit } from './plans.ts';

export const MAX_STORES = 6;
type Row = { id: string; name: string };

/** Conta principal (dona da assinatura). Se a coluna ainda não existe ou não há pai, é a própria conta. */
export async function ownerOf(env: Env, id: string): Promise<string> {
  try {
    const r = await env.DB.prepare('SELECT parent_id p FROM accounts WHERE id=?').bind(id).first<{ p: string | null }>();
    return r?.p || id;
  } catch { return id; }
}

/** Lista as lojas da conta: a principal primeiro e depois as criadas. */
export async function listStores(env: Env, owner: string): Promise<Row[]> {
  const main = await env.DB.prepare('SELECT id,name FROM accounts WHERE id=?').bind(owner).first<Row>();
  let kids: Row[] = [];
  try { kids = (await env.DB.prepare('SELECT id,name FROM accounts WHERE parent_id=? ORDER BY created_at').bind(owner).all<Row>()).results ?? []; } catch { /* sem migração */ }
  return main ? [main, ...kids] : kids;
}

const clean = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);

/** Rotas /api/stores*. Devolve null quando o caminho não é daqui. */
export async function storesApi(env: Env, req: Request, p: string, acct: string, cookie: (id: string) => Promise<string>): Promise<Response | null> {
  if (!p.startsWith('/api/stores')) return null;
  const J = (d: unknown, s = 200, h: HeadersInit = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...h } });
  const owner = await ownerOf(env, acct);
  const b = (await req.json().catch(() => ({}))) as { id?: string; name?: string };

  if (p === '/api/stores' && req.method === 'POST') {
    const name = clean(b.name);
    if (name.length < 2) return J({ error: 'Dê um nome para a loja (mínimo 2 letras)' }, 400);
    const list = await listStores(env, owner);
    const sub = await env.DB.prepare('SELECT plan FROM subscriptions WHERE account_id=?').bind(owner).first<{ plan: string }>().catch(() => null);
    const lim = Math.min(MAX_STORES, storeLimit(sub?.plan));
    if (list.length >= lim) return J({ error: `Seu plano permite ${lim} ${lim === 1 ? 'loja' : 'lojas'}. Faça upgrade para criar mais.`, upgrade: true }, 409);
    if (list.some((s) => s.name.toLowerCase() === name.toLowerCase())) return J({ error: 'Você já tem uma loja com esse nome' }, 409);
    const o = await env.DB.prepare('SELECT niche,quiz,auto_answer FROM accounts WHERE id=?').bind(owner).first<{ niche: string; quiz: string | null; auto_answer: number }>();
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare('INSERT INTO accounts (id,name,email,phone,document,pass_salt,pass_hash,niche,auto_answer,quiz,created_at,email_verified,parent_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?)')
        .bind(id, name, `loja+${id}@lojas.starkdrop.online`, '', '', '', '', o?.niche ?? '', o?.auto_answer ?? 0, o?.quiz ?? null, Date.now(), owner).run();
    } catch { return J({ error: 'Não foi possível criar a loja agora. Tente de novo em instantes.' }, 500); }
    return J({ ok: true, id, stores: await listStores(env, owner) }, 200, { 'set-cookie': await cookie(id) });
  }

  if (p === '/api/stores/switch' && req.method === 'POST') {
    const id = String(b.id ?? '');
    if (!(await listStores(env, owner)).some((s) => s.id === id)) return J({ error: 'Loja não encontrada' }, 404);
    return J({ ok: true }, 200, { 'set-cookie': await cookie(id) });
  }

  if (p === '/api/stores/rename' && req.method === 'POST') {
    const name = clean(b.name);
    if (name.length < 2) return J({ error: 'Nome muito curto' }, 400);
    await env.DB.prepare('UPDATE accounts SET name=? WHERE id=? AND (id=? OR parent_id=?)').bind(name, acct, owner, owner).run();
    return J({ ok: true });
  }
  return J({ error: 'Rota não encontrada' }, 404);
}
