import { merchantToken, mlGet, type Env } from './ml.ts';
import { notify } from './notify.ts';

const json = (data: unknown, status = 200) => Response.json(data, { status });
export type MonitoredItem = { id: string; merchant_id: string; source_item_id: string; source_price: number; published_item_id: string | null; stock_sync: number; title?: string; source_stock?: number | null };

export async function operationsReady(env: Env): Promise<boolean> {
  const state = await env.DB.prepare(`SELECT (
    EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='supplier_feedback')
    AND EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='operation_notes')
    AND (SELECT COUNT(*) FROM pragma_table_info('catalog') WHERE name IN
      ('previous_price','source_stock','stock_sync','checked_at','sync_error'))=5
  ) AS ready`).first<{ ready: number }>();
  return state?.ready === 1;
}

/** Read supplier data first; opt-in stock updates never change the merchant's price. */
export async function syncItem(env: Env, row: MonitoredItem) {
  if (row.source_item_id.startsWith('ext:')) return true; // produto de outra loja: sem monitor automático
  try {
    const token = await merchantToken(env, row.merchant_id);
    const source = await mlGet<{ price: number; available_quantity: number; status: string }>(`/items/${row.source_item_id}`, token);
    if (!Number.isFinite(source.price) || source.price < 0 || !Number.isInteger(source.available_quantity) || source.available_quantity < 0) throw new Error('Fornecedor retornou preço ou estoque inválido');
    const stock = source.status === 'active' ? source.available_quantity : 0;
    if (row.stock_sync && row.published_item_id) {
      const response = await fetch(`https://api.mercadolibre.com/items/${row.published_item_id}`, {
        method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ available_quantity: stock }),
      });
      if (!response.ok) throw new Error(`Mercado Livre recusou atualização do estoque (${response.status})`);
    }
    await env.DB.prepare('UPDATE catalog SET previous_price=CASE WHEN source_price<>? THEN source_price ELSE previous_price END,source_price=?,source_stock=?,checked_at=?,sync_error=NULL WHERE id=? AND merchant_id=?')
      .bind(source.price, source.price, stock, Date.now(), row.id, row.merchant_id).run();
    const day = new Date().toISOString().slice(0, 10);
    if (row.title && source.price > row.source_price) await notify(env, row.merchant_id, 'cost_up', { ref: day, data: { title: row.title, from: row.source_price, to: source.price } });
    if (row.title && stock === 0 && (row.source_stock ?? 1) > 0) await notify(env, row.merchant_id, 'out_of_stock', { ref: day, data: { title: row.title } });
    return true;
  } catch (error) {
    await env.DB.prepare('UPDATE catalog SET checked_at=?,sync_error=? WHERE id=? AND merchant_id=?')
      .bind(Date.now(), error instanceof Error ? error.message.slice(0, 200) : 'Falha na sincronização', row.id, row.merchant_id).run();
    return false;
  }
}

export async function operations(req: Request, env: Env, acct: string): Promise<Response | null> {
  const p = new URL(req.url).pathname;
  if (!['/api/monitor', '/api/monitor/sync', '/api/supplier-feedback', '/api/notes', '/api/my-suppliers'].includes(p) && !p.startsWith('/api/notes/') && !p.startsWith('/api/my-suppliers/')) return null;
  if (p.startsWith('/api/my-suppliers')) return mySuppliers(req, env, acct, p);
  if (!(await operationsReady(env))) return json({ error: 'Esta área está pronta e aguarda a configuração do banco de dados. Os demais recursos continuam disponíveis.', code: 'migration_pending' }, 503);
  if (p === '/api/monitor' && req.method === 'GET') return json({ items: (await env.DB.prepare('SELECT id,title,picture,source_price,previous_price,sale_price,source_stock,stock_sync,checked_at,sync_error,published_item_id FROM catalog WHERE merchant_id=? ORDER BY created_at DESC LIMIT 200').bind(acct).all()).results });
  if (p === '/api/monitor' && req.method === 'POST') {
    const b = await req.json() as { id?: string; enabled?: boolean };
    if (typeof b.enabled !== 'boolean') return json({ error: 'Escolha ativar ou desativar' }, 400);
    const result = await env.DB.prepare('UPDATE catalog SET stock_sync=? WHERE id=? AND merchant_id=?').bind(b.enabled ? 1 : 0, b.id ?? '', acct).run();
    return result.meta.changes ? json({ ok: true }) : json({ error: 'Produto não encontrado' }, 404);
  }
  if (p === '/api/monitor/sync' && req.method === 'POST') {
    const b = await req.json() as { id?: string };
    const row = await env.DB.prepare('SELECT id,merchant_id,source_item_id,source_price,published_item_id,stock_sync FROM catalog WHERE id=? AND merchant_id=?').bind(b.id ?? '', acct).first<MonitoredItem>();
    if (!row) return json({ error: 'Produto não encontrado' }, 404);
    return (await syncItem(env, row)) ? json({ ok: true }) : json({ error: 'Não foi possível atualizar. Consulte o erro no monitor.' }, 502);
  }
  if (p === '/api/supplier-feedback' && req.method === 'GET') return json({ items: (await env.DB.prepare('SELECT seller_id,stars,note,updated_at FROM supplier_feedback WHERE account_id=?').bind(acct).all()).results });
  if (p === '/api/supplier-feedback' && req.method === 'POST') {
    const b = await req.json() as { seller_id?: string; stars?: number; note?: string };
    if (!/^\d{1,20}$/.test(String(b.seller_id ?? '')) || !Number.isInteger(b.stars) || b.stars! < 1 || b.stars! > 5) return json({ error: 'Informe fornecedor e nota entre 1 e 5' }, 400);
    await env.DB.prepare('INSERT INTO supplier_feedback(account_id,seller_id,stars,note,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(account_id,seller_id) DO UPDATE SET stars=excluded.stars,note=excluded.note,updated_at=excluded.updated_at')
      .bind(acct, b.seller_id, b.stars, String(b.note ?? '').trim().slice(0, 2000), Date.now()).run();
    return json({ ok: true });
  }
  if (p === '/api/notes' && req.method === 'GET') return json({ items: (await env.DB.prepare('SELECT id,title,body,created_at FROM operation_notes WHERE account_id=? ORDER BY created_at DESC LIMIT 100').bind(acct).all()).results });
  if (p === '/api/notes' && req.method === 'POST') {
    const b = await req.json() as { title?: string; body?: string };
    const title = String(b.title ?? '').trim(), body = String(b.body ?? '').trim();
    if (!title || !body || title.length > 100 || body.length > 4000) return json({ error: 'Preencha título (até 100) e nota (até 4000 caracteres)' }, 400);
    await env.DB.prepare('INSERT INTO operation_notes(id,account_id,title,body,created_at) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), acct, title, body, Date.now()).run();
    return json({ ok: true });
  }
  if (p.startsWith('/api/notes/') && req.method === 'DELETE') {
    const result = await env.DB.prepare('DELETE FROM operation_notes WHERE id=? AND account_id=?').bind(p.split('/').pop(), acct).run();
    return result.meta.changes ? json({ ok: true }) : json({ error: 'Nota não encontrada' }, 404);
  }
  return null;
}

/** Fornecedores cadastrados pelo próprio lojista (contato, prazo, observações). */
async function mySuppliers(req: Request, env: Env, acct: string, p: string): Promise<Response> {
  const t = await env.DB.prepare("SELECT 1 ok FROM sqlite_master WHERE type='table' AND name='my_suppliers'").first();
  if (!t) return json({ error: 'Esta área está pronta e aguarda a configuração do banco de dados. Os demais recursos continuam disponíveis.', code: 'migration_pending' }, 503);
  if (p === '/api/my-suppliers' && req.method === 'GET') return json({ items: (await env.DB.prepare('SELECT id,name,contact,link,category,lead_days,note,created_at FROM my_suppliers WHERE account_id=? ORDER BY created_at DESC LIMIT 200').bind(acct).all()).results });
  if (p === '/api/my-suppliers' && req.method === 'POST') {
    const b = await req.json() as { name?: string; contact?: string; link?: string; category?: string; lead_days?: number | string; note?: string };
    const name = String(b.name ?? '').trim(), contact = String(b.contact ?? '').trim(), category = String(b.category ?? '').trim(), note = String(b.note ?? '').trim();
    let link = String(b.link ?? '').trim();
    if (!name || name.length > 80 || contact.length > 120 || category.length > 60 || note.length > 2000) return json({ error: 'Informe o nome do fornecedor (até 80 caracteres) e revise os campos.' }, 400);
    if (link) { if (!/^https?:\/\//i.test(link)) link = 'https://' + link; try { const u = new URL(link); if (!/^https?:$/.test(u.protocol)) throw 0; link = u.toString().slice(0, 300); } catch { return json({ error: 'Link inválido' }, 400); } }
    const lead = b.lead_days === '' || b.lead_days == null ? null : Number(b.lead_days);
    if (lead !== null && (!Number.isInteger(lead) || lead < 0 || lead > 365)) return json({ error: 'Prazo deve ser de 0 a 365 dias' }, 400);
    const n = (await env.DB.prepare('SELECT COUNT(*) n FROM my_suppliers WHERE account_id=?').bind(acct).first<{ n: number }>())?.n ?? 0;
    if (n >= 200) return json({ error: 'Limite de 200 fornecedores atingido' }, 403);
    await env.DB.prepare('INSERT INTO my_suppliers(id,account_id,name,contact,link,category,lead_days,note,created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), acct, name, contact, link, category, lead, note, Date.now()).run();
    return json({ ok: true });
  }
  if (p.startsWith('/api/my-suppliers/') && req.method === 'DELETE') {
    const r = await env.DB.prepare('DELETE FROM my_suppliers WHERE id=? AND account_id=?').bind(p.split('/').pop(), acct).run();
    return r.meta.changes ? json({ ok: true }) : json({ error: 'Fornecedor não encontrado' }, 404);
  }
  return json({ error: 'Não encontrado' }, 404);
}

export async function syncCatalog(env: Env) {
  if (!(await operationsReady(env))) return;
  const rows = (await env.DB.prepare("SELECT c.id,c.merchant_id,c.source_item_id,c.source_price,c.published_item_id,c.stock_sync,c.title,c.source_stock FROM catalog c JOIN subscriptions s ON s.account_id=c.merchant_id JOIN ml_connections m ON m.account_id=c.merchant_id WHERE s.status='active' AND s.paid_until>? ORDER BY COALESCE(c.checked_at,0) ASC LIMIT 20").bind(Date.now() - 3 * 86400000).all()).results as MonitoredItem[];
  for (const row of rows) await syncItem(env, row);
}
