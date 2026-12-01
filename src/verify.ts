import type { Env } from './ml.ts';

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer)).map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const TTL = 24 * 3_600_000, COOLDOWN = 60_000;

/** A confirmação de e-mail só vale depois da migração 0008. Sem ela, contas seguem como antes. */
export async function verifyReady(env: Env): Promise<boolean> {
  const r = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM pragma_table_info('accounts') WHERE name='email_verified')=1 AND EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='email_tokens') AS ok").first<{ ok: number }>();
  return r?.ok === 1;
}
export const mailConfigured = (env: Env) => Boolean(env.RESEND_API_KEY);

export type SendResult = 'sent' | 'cooldown' | 'failed';
export async function sendVerification(env: Env, accountId: string, email: string, name: string): Promise<SendResult> {
  const last = await env.DB.prepare('SELECT MAX(created_at) t FROM email_tokens WHERE account_id=?').bind(accountId).first<{ t: number | null }>();
  if (last?.t && Date.now() - last.t < COOLDOWN) return 'cooldown';
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare('DELETE FROM email_tokens WHERE account_id=? OR expires_at<?').bind(accountId, Date.now()).run();
  await env.DB.prepare('INSERT INTO email_tokens(token_hash,account_id,expires_at,created_at) VALUES (?,?,?,?)').bind(await sha(token), accountId, Date.now() + TTL, Date.now()).run();
  const link = `${env.APP_URL}/api/verify-email?token=${token}`;
  const first = esc(name.split(' ')[0] || 'olá');
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0B1B3A"><h2 style="margin:0 0 12px">Confirme seu e-mail</h2><p>Oi, ${first}! Falta só um passo para ativar sua conta na Stark.</p><p style="margin:28px 0"><a href="${link}" style="background:#2563EB;color:#fff;text-decoration:none;padding:14px 26px;border-radius:999px;font-weight:600;display:inline-block">Confirmar e-mail</a></p><p style="font-size:13px;color:#46587A">Se o botão não abrir, copie este link no navegador:<br>${link}</p><p style="font-size:13px;color:#46587A">O link vale por 24 horas. Se você não criou esta conta, ignore este e-mail.</p></div>`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM || 'Stark <nao-responda@starkdrop.online>', to: [email], subject: 'Confirme seu e-mail na Stark', html, text: `Confirme seu e-mail na Stark: ${link} (vale por 24 horas)` }),
    });
    return res.ok ? 'sent' : 'failed';
  } catch { return 'failed'; }
}

/** Consome o token e marca o e-mail como confirmado. Devolve o id da conta ou null. */
export async function consumeToken(env: Env, token: string): Promise<string | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await env.DB.prepare('SELECT account_id,expires_at FROM email_tokens WHERE token_hash=?').bind(await sha(token)).first<{ account_id: string; expires_at: number }>();
  if (!row || row.expires_at < Date.now()) return null;
  await env.DB.batch([env.DB.prepare('UPDATE accounts SET email_verified=1 WHERE id=?').bind(row.account_id), env.DB.prepare('DELETE FROM email_tokens WHERE account_id=?').bind(row.account_id)]);
  return row.account_id;
}
