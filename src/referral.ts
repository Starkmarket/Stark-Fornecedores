import type { Env } from './ml.ts';
import { notify } from './notify.ts';
import { planById } from './plans.ts';

export const REFERRAL_RATE = 0.5;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });

function newCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(b, (x) => ALPHA[x % ALPHA.length]).join('');
}

/** Código de indicação da conta (criado na primeira consulta). */
export async function codeFor(env: Env, acct: string): Promise<{ code: string; pix_key: string | null }> {
  const row = await env.DB.prepare('SELECT code,pix_key FROM referral_codes WHERE account_id=?').bind(acct).first<{ code: string; pix_key: string | null }>();
  if (row) return row;
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const r = await env.DB.prepare('INSERT OR IGNORE INTO referral_codes(account_id,code,created_at) VALUES (?,?,?)').bind(acct, code, Date.now()).run();
    if (r.meta.changes) return { code, pix_key: null };
    const again = await env.DB.prepare('SELECT code,pix_key FROM referral_codes WHERE account_id=?').bind(acct).first<{ code: string; pix_key: string | null }>();
    if (again) return again;
  }
  throw new Error('código de indicação indisponível');
}

/** Liga a conta nova a quem indicou (cookie sd_ref). Nunca lança erro. */
export async function attachReferral(env: Env, req: Request, newId: string): Promise<void> {
  try {
    const m = /(?:^|;\s*)sd_ref=([A-Za-z0-9]{6,12})/.exec(req.headers.get('cookie') ?? '');
    if (!m) return;
    const owner = await env.DB.prepare('SELECT account_id id FROM referral_codes WHERE code=?').bind(m[1].toUpperCase()).first<{ id: string }>();
    if (!owner || owner.id === newId) return;
    await env.DB.prepare('INSERT OR IGNORE INTO referrals(referred_id,referrer_id,created_at) VALUES (?,?,?)').bind(newId, owner.id, Date.now()).run();
  } catch { /* tabelas ainda não migradas */ }
}

/** 50% de cada cobrança paga do indicado, no máximo uma comissão por mês e por indicado. Nunca lança erro. */
export async function creditCommission(env: Env, referredId: string, planId: string): Promise<void> {
  try {
    const r = await env.DB.prepare('SELECT referrer_id id FROM referrals WHERE referred_id=?').bind(referredId).first<{ id: string }>();
    const plan = planById(planId as never);
    if (!r || !plan) return;
    const amount = Math.floor(plan.price_cents * REFERRAL_RATE);
    const month = new Date().toISOString().slice(0, 7);
    const ins = await env.DB.prepare('INSERT OR IGNORE INTO referral_commissions(id,referrer_id,referred_id,ref,amount_cents,status,created_at) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(), r.id, referredId, month, amount, 'pending', Date.now()).run();
    if (ins.meta.changes) await notify(env, r.id, 'referral_paid', { ref: `${referredId}-${month}`, data: { amount: amount / 100 } });
  } catch { /* tabelas ainda não migradas */ }
}

export async function referralApi(req: Request, env: Env, acct: string, p: string): Promise<Response | null> {
  if (p === '/api/referral' && req.method === 'GET') {
    try {
      const { code, pix_key } = await codeFor(env, acct);
      const q = async (sql: string, ...a: unknown[]) => (await env.DB.prepare(sql).bind(...a).first<{ n: number }>())?.n ?? 0;
      const signups = await q('SELECT COUNT(*) n FROM referrals WHERE referrer_id=?', acct);
      const paying = await q('SELECT COUNT(DISTINCT referred_id) n FROM referral_commissions WHERE referrer_id=?', acct);
      const pending = await q("SELECT COALESCE(SUM(amount_cents),0) n FROM referral_commissions WHERE referrer_id=? AND status='pending'", acct);
      const paid = await q("SELECT COALESCE(SUM(amount_cents),0) n FROM referral_commissions WHERE referrer_id=? AND status='paid'", acct);
      const items = (await env.DB.prepare('SELECT c.amount_cents,c.status,c.ref,c.created_at,a.name FROM referral_commissions c LEFT JOIN accounts a ON a.id=c.referred_id WHERE c.referrer_id=? ORDER BY c.created_at DESC LIMIT 20').bind(acct).all()).results as { amount_cents: number; status: string; ref: string; created_at: number; name: string | null }[];
      return json({
        code, link: `${env.APP_URL}/?ref=${code}`, rate: REFERRAL_RATE * 100, pix_key,
        stats: { signups, paying, pending_cents: pending, paid_cents: paid },
        items: items.map((i) => ({ amount_cents: i.amount_cents, status: i.status, month: i.ref, at: i.created_at, who: (i.name ?? 'Indicado').split(' ')[0] })),
      });
    } catch (e) { console.error('[referral]', e instanceof Error ? e.message : e); return json({ error: 'O programa de indicação ainda está sendo ativado. Tente de novo em instantes.' }, 503); }
  }
  if (p === '/api/referral/pix' && req.method === 'POST') {
    const b = (await req.json().catch(() => ({}))) as { pix_key?: string };
    const key = String(b.pix_key ?? '').trim();
    if (key.length < 5 || key.length > 120) return json({ error: 'Informe uma chave Pix válida' }, 400);
    try { await codeFor(env, acct); await env.DB.prepare('UPDATE referral_codes SET pix_key=? WHERE account_id=?').bind(key, acct).run(); }
    catch { return json({ error: 'Indisponível no momento' }, 503); }
    return json({ ok: true });
  }
  return null;
}
