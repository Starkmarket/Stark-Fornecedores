import type { Env } from './ml.ts';
import { merchantToken, mlGet } from './ml.ts';
import { notify } from './notify.ts';
import { planById } from './plans.ts';
import { verifyReady } from './verify.ts';

const H = 3_600_000, D = 24 * H;

async function safe(name: string, fn: () => Promise<void>) {
  try { await fn(); } catch (e) { console.error('[lifecycle]', name, e instanceof Error ? e.message : e); }
}
const all = async <T>(env: Env, sql: string, ...args: unknown[]) => (await env.DB.prepare(sql).bind(...args).all()).results as T[];

/** Rotinas de e-mail por tempo. Chamada uma vez por hora pelo cron. Cada e-mail é enviado uma só vez por (conta, tipo, referência). */
export async function runLifecycle(env: Env, now = new Date()): Promise<void> {
  if (!env.RESEND_API_KEY) return;
  const t = now.getTime();
  const verified = (await verifyReady(env)) ? ' AND a.email_verified=1' : '';

  await safe('no_ml', async () => {
    for (const r of await all<{ id: string }>(env, `SELECT a.id FROM accounts a JOIN subscriptions s ON s.account_id=a.id WHERE s.status='active' AND s.updated_at<? AND s.updated_at>? AND NOT EXISTS (SELECT 1 FROM ml_connections m WHERE m.account_id=a.id) LIMIT 50`, t - D, t - 14 * D)) await notify(env, r.id, 'no_ml');
  });
  await safe('no_import', async () => {
    for (const r of await all<{ id: string }>(env, `SELECT a.id FROM accounts a JOIN subscriptions s ON s.account_id=a.id JOIN ml_connections m ON m.account_id=a.id WHERE s.status='active' AND s.updated_at<? AND s.updated_at>? AND NOT EXISTS (SELECT 1 FROM catalog c WHERE c.merchant_id=a.id) LIMIT 50`, t - 2 * D, t - 21 * D)) await notify(env, r.id, 'no_import');
  });
  await safe('abandoned', async () => {
    for (const r of await all<{ id: string }>(env, `SELECT a.id FROM accounts a WHERE a.created_at<? AND a.created_at>?${verified} AND NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.account_id=a.id AND s.status IN ('active','past_due','canceled')) LIMIT 50`, t - D, t - 7 * D)) await notify(env, r.id, 'abandoned');
  });
  await safe('ml_expired', async () => {
    const rows = await all<{ id: string }>(env, `SELECT m.account_id id FROM ml_connections m JOIN subscriptions s ON s.account_id=m.account_id WHERE s.status='active' AND m.token_expires_at<? ORDER BY m.token_expires_at ASC LIMIT 30`, t);
    for (const r of rows) {
      try { await merchantToken(env, r.id); }
      catch (e) { if (/ML oauth (400|401|403)/.test(e instanceof Error ? e.message : '')) await notify(env, r.id, 'ml_expired', { ref: now.toISOString().slice(0, 10).slice(0, 7) + '-w' + Math.floor(now.getUTCDate() / 7) }); }
    }
  });
  await safe('limit', async () => {
    for (const r of await all<{ id: string; plan: string; n: number }>(env, `SELECT s.account_id id, s.plan plan, (SELECT COUNT(*) FROM catalog c WHERE c.merchant_id=s.account_id) n FROM subscriptions s WHERE s.status='active' LIMIT 500`)) {
      const plan = planById(r.plan); if (!plan?.max_products) continue;
      if (r.n >= Math.ceil(plan.max_products * 0.8)) await notify(env, r.id, 'limit', { ref: plan.id, data: { used: r.n, max: plan.max_products, plan: plan.name } });
    }
  });
  // Resumo semanal: segunda-feira, 8h em Brasília (11h UTC), só Pro e Escala.
  if (now.getUTCDay() === 1 && now.getUTCHours() === 11) await safe('weekly', async () => {
    const since = t - 7 * D;
    for (const r of await all<{ id: string }>(env, `SELECT s.account_id id FROM subscriptions s WHERE s.status='active' AND s.plan IN ('pro','escala') LIMIT 200`)) {
      const q = async (sql: string, ...a: unknown[]) => (await env.DB.prepare(sql).bind(...a).first<{ n: number }>())?.n ?? 0;
      const products = await q('SELECT COUNT(*) n FROM catalog WHERE merchant_id=?', r.id);
      if (!products) continue;
      const published = await q("SELECT COUNT(*) n FROM catalog WHERE merchant_id=? AND published_item_id IS NOT NULL", r.id);
      const changes = await q('SELECT COUNT(*) n FROM catalog WHERE merchant_id=? AND previous_price IS NOT NULL AND checked_at>?', r.id, since).catch(() => 0);
      const out = await q('SELECT COUNT(*) n FROM catalog WHERE merchant_id=? AND source_stock=0', r.id).catch(() => 0);
      const orders = await q('SELECT COUNT(*) n FROM fulfillment WHERE account_id=? AND updated_at>?', r.id, since).catch(() => 0);
      await notify(env, r.id, 'weekly', { ref: now.toISOString().slice(0, 10), data: { products, published, changes, out, orders } });
    }
  });
}

type Order = { id: number; status: string; total_amount: number; date_created: string; shipping?: { id?: number }; order_items?: { item: { title: string }; quantity: number }[] };

/** Pedidos novos e com problema (cancelado ou não entregue). Chamada a cada 15 min; poucas contas por vez para respeitar os limites. */
export async function runOrderAlerts(env: Env, now = new Date()): Promise<void> {
  const accounts = await all<{ id: string; ml_user_id: string }>(env, `SELECT m.account_id id, m.ml_user_id ml_user_id FROM ml_connections m JOIN subscriptions s ON s.account_id=m.account_id WHERE s.status='active' ORDER BY RANDOM() LIMIT 6`);
  const from = encodeURIComponent(new Date(now.getTime() - 10 * D).toISOString());
  for (const a of accounts) {
    await safe('orders', async () => {
      const token = await merchantToken(env, a.id);
      const o = await mlGet<{ results: Order[] }>(`/orders/search?seller=${a.ml_user_id}&order.date_created.from=${from}&sort=date_desc&limit=15`, token);
      const done = new Set((await all<{ ref: string }>(env, `SELECT ref FROM notifications WHERE account_id=? AND kind='order_delivered'`, a.id).catch(() => [])).map((x) => x.ref));
      let ships = 0;
      for (const r of o.results) {
        const oi = r.order_items?.[0]; const data = { id: r.id, title: oi?.item.title ?? '', qty: oi?.quantity ?? 1, amount: r.total_amount };
        if (r.status === 'paid') {
          if (t(now) - Date.parse(r.date_created) < D) await notify(env, a.id, 'order_new', { ref: String(r.id), data });
          if (r.shipping?.id && ships < 5 && !done.has(String(r.id))) {
            ships++;
            const sh = await mlGet<{ status?: string }>(`/shipments/${r.shipping.id}`, token).catch(() => null);
            if (sh?.status === 'delivered') await notify(env, a.id, 'order_delivered', { ref: String(r.id), data });
            else if (sh?.status === 'not_delivered') await notify(env, a.id, 'order_problem', { ref: `nd-${r.id}`, data: { ...data, reason: 'não foi entregue ao comprador' } });
          }
        } else if (r.status === 'cancelled' && t(now) - Date.parse(r.date_created) < 2 * D) await notify(env, a.id, 'order_problem', { ref: `c-${r.id}`, data: { ...data, reason: 'foi cancelado' } });
      }
    });
  }
}
const t = (d: Date) => d.getTime();
