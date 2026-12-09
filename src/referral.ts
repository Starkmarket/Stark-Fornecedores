import type { Env } from './ml.ts';
import { notify } from './notify.ts';
import { planById } from './plans.ts';

export const REFERRAL_RATE = 0.5;
export const MIN_WITHDRAW_CENTS = 2000;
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

async function ipHash(req: Request): Promise<string | null> {
  const ip = req.headers.get('cf-connecting-ip');
  if (!ip) return null;
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`stark-ref:${ip}`));
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

/** Guarda o IP (só o hash) em que a conta apareceu. Nunca lança erro. */
export async function rememberIp(env: Env, req: Request, acct: string): Promise<void> {
  try {
    const h = await ipHash(req);
    if (h) await env.DB.prepare('INSERT OR IGNORE INTO account_ips(account_id,ip_hash,seen_at) VALUES (?,?,?)').bind(acct, h, Date.now()).run();
  } catch { /* tabela ainda não migrada */ }
}

/** Liga a conta nova a quem indicou (cookie sd_ref). Nunca lança erro. */
export async function attachReferral(env: Env, req: Request, newId: string): Promise<void> {
  try {
    const m = /(?:^|;\s*)sd_ref=([A-Za-z0-9]{6,12})/.exec(req.headers.get('cookie') ?? '');
    if (!m) return;
    const owner = await env.DB.prepare('SELECT account_id id FROM referral_codes WHERE code=?').bind(m[1].toUpperCase()).first<{ id: string }>();
    await rememberIp(env, req, newId);
    if (!owner || owner.id === newId) return;
    const h = await ipHash(req);
    if (h && (await env.DB.prepare('SELECT 1 FROM account_ips WHERE account_id=? AND ip_hash=?').bind(owner.id, h).first())) return; // mesmo IP: não conta
    await env.DB.prepare('INSERT OR IGNORE INTO referrals(referred_id,referrer_id,created_at) VALUES (?,?,?)').bind(newId, owner.id, Date.now()).run();
  } catch { /* tabelas ainda não migradas */ }
}

/** 50% de cada cobrança paga do indicado, no máximo uma comissão por mês e por indicado. Nunca lança erro. */
export async function creditCommission(env: Env, referredId: string, planId: string, cycle: 'month' | 'year' = 'month'): Promise<void> {
  try {
    const r = await env.DB.prepare('SELECT referrer_id id FROM referrals WHERE referred_id=?').bind(referredId).first<{ id: string }>();
    const plan = planById(planId as never);
    if (!r || !plan) return;
    const amount = Math.floor((cycle === 'year' ? (plan.annual_price_cents ?? plan.price_cents * 6) : plan.price_cents) * REFERRAL_RATE);
    const month = new Date().toISOString().slice(0, 7);
    const ins = await env.DB.prepare('INSERT OR IGNORE INTO referral_commissions(id,referrer_id,referred_id,ref,amount_cents,status,created_at) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(), r.id, referredId, month, amount, 'pending', Date.now()).run();
    if (ins.meta.changes) await notify(env, r.id, 'referral_paid', { ref: `${referredId}-${month}`, data: { amount: amount / 100 } });
  } catch { /* tabelas ainda não migradas */ }
}

export async function referralApi(req: Request, env: Env, acct: string, p: string): Promise<Response | null> {
  if (p === '/api/referral' && req.method === 'GET') {
    try {
      await rememberIp(env, req, acct);
      const { code, pix_key } = await codeFor(env, acct);
      const q = async (sql: string, ...a: unknown[]) => (await env.DB.prepare(sql).bind(...a).first<{ n: number }>())?.n ?? 0;
      const signups = await q('SELECT COUNT(*) n FROM referrals WHERE referrer_id=?', acct);
      const paying = await q('SELECT COUNT(DISTINCT referred_id) n FROM referral_commissions WHERE referrer_id=?', acct);
      const pending = await q("SELECT COALESCE(SUM(amount_cents),0) n FROM referral_commissions WHERE referrer_id=? AND status='pending'", acct);
      const paid = await q("SELECT COALESCE(SUM(amount_cents),0) n FROM referral_commissions WHERE referrer_id=? AND status='paid'", acct);
      const requested = await q("SELECT COALESCE(SUM(amount_cents),0) n FROM referral_commissions WHERE referrer_id=? AND status='requested'", acct);
      const items = (await env.DB.prepare('SELECT c.amount_cents,c.status,c.ref,c.created_at,a.name FROM referral_commissions c LEFT JOIN accounts a ON a.id=c.referred_id WHERE c.referrer_id=? ORDER BY c.created_at DESC LIMIT 20').bind(acct).all()).results as { amount_cents: number; status: string; ref: string; created_at: number; name: string | null }[];
      const people = (await env.DB.prepare('SELECT r.created_at,a.name,a.email,(SELECT COALESCE(SUM(amount_cents),0) FROM referral_commissions c WHERE c.referred_id=r.referred_id) earned,(SELECT COUNT(*) FROM referral_commissions c WHERE c.referred_id=r.referred_id) paid FROM referrals r LEFT JOIN accounts a ON a.id=r.referred_id WHERE r.referrer_id=? ORDER BY r.created_at DESC LIMIT 50').bind(acct).all()).results as { created_at: number; name: string | null; email: string | null; earned: number; paid: number }[];
      const wds = (await env.DB.prepare('SELECT amount_cents,status,created_at,paid_at FROM referral_withdrawals WHERE account_id=? ORDER BY created_at DESC LIMIT 10').bind(acct).all()).results as { amount_cents: number; status: string; created_at: number; paid_at: number | null }[];
      const mask = (e: string | null) => { const [u = '', d = ''] = (e ?? '').split('@'); return u ? `${u.slice(0, 2)}${'•'.repeat(Math.max(2, Math.min(5, u.length - 2)))}@${d}` : ''; };
      return json({
        code, link: `${env.APP_URL}/?ref=${code}`, rate: REFERRAL_RATE * 100, pix_key, min_withdraw_cents: MIN_WITHDRAW_CENTS,
        stats: { signups, paying, pending_cents: pending, requested_cents: requested, paid_cents: paid },
        items: items.map((i) => ({ amount_cents: i.amount_cents, status: i.status, month: i.ref, at: i.created_at, who: (i.name ?? 'Indicado').split(' ')[0] })),
        people: people.map((x) => ({ who: (x.name ?? 'Indicado').split(' ')[0], email: mask(x.email), at: x.created_at, paying: x.paid > 0, earned_cents: x.earned })),
        withdrawals: wds,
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
  if (p === '/api/referral/withdraw' && req.method === 'POST') {
    try {
      const { pix_key } = await codeFor(env, acct);
      if (!pix_key) return json({ error: 'Salve sua chave Pix antes de pedir o saque.' }, 400);
      const id = crypto.randomUUID();
      await env.DB.prepare("UPDATE referral_commissions SET status='requested', withdrawal_id=? WHERE referrer_id=? AND status='pending'").bind(id, acct).run();
      const sum = (await env.DB.prepare('SELECT COALESCE(SUM(amount_cents),0) n FROM referral_commissions WHERE withdrawal_id=?').bind(id).first<{ n: number }>())?.n ?? 0;
      if (sum < MIN_WITHDRAW_CENTS) {
        await env.DB.prepare("UPDATE referral_commissions SET status='pending', withdrawal_id=NULL WHERE withdrawal_id=?").bind(id).run();
        return json({ error: `O saque mínimo é R$ ${(MIN_WITHDRAW_CENTS / 100).toFixed(2).replace('.', ',')}.` }, 400);
      }
      await env.DB.prepare('INSERT INTO referral_withdrawals(id,account_id,amount_cents,pix_key,created_at) VALUES (?,?,?,?,?)').bind(id, acct, sum, pix_key, Date.now()).run();
      return json({ ok: true, amount_cents: sum });
    } catch (e) { console.error('[referral-withdraw]', e instanceof Error ? e.message : e); return json({ error: 'Saque indisponível no momento. Tente de novo em instantes.' }, 503); }
  }
  return null;
}
