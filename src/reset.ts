import { hashPassword } from './auth.ts';
import type { Env } from './ml.ts';

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer)).map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const TTL = 3_600_000, COOLDOWN = 60_000;

/** Envia o link de redefinição. Nunca revela se o e-mail existe: quem chama responde sempre "ok". */
export async function sendReset(env: Env, email: string): Promise<void> {
  if (!env.RESEND_API_KEY) { console.error('[reset] RESEND_API_KEY ausente'); return; }
  try {
    const a = await env.DB.prepare('SELECT id,name FROM accounts WHERE email=?').bind(email).first<{ id: string; name: string }>();
    if (!a) return;
    const last = await env.DB.prepare('SELECT MAX(created_at) t FROM password_resets WHERE account_id=?').bind(a.id).first<{ t: number | null }>();
    if (last?.t && Date.now() - last.t < COOLDOWN) return;
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare('DELETE FROM password_resets WHERE account_id=? OR expires_at<?').bind(a.id, Date.now()).run();
    await env.DB.prepare('INSERT INTO password_resets(token_hash,account_id,expires_at,created_at) VALUES (?,?,?,?)').bind(await sha(token), a.id, Date.now() + TTL, Date.now()).run();
    const link = `${env.APP_URL}/redefinir/#${token}`;
    const first = esc(a.name.split(' ')[0] || 'olá');
    const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0B1B3A"><h2 style="margin:0 0 12px">Redefinir sua senha</h2><p>Oi, ${first}! Recebemos um pedido para criar uma nova senha na Stark.</p><p style="margin:28px 0"><a href="${link}" style="background:#2563EB;color:#fff;text-decoration:none;padding:13px 22px;border-radius:6px;font-weight:600;display:inline-block">Criar nova senha</a></p><p style="font-size:13px;color:#33466B">O link vale por 1 hora e só funciona uma vez. Se não foi você, ignore este e-mail: sua senha continua a mesma.</p></div>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM || 'Stark <nao-responda@starkdrop.online>', to: [email], subject: 'Redefinir sua senha na Stark', html, text: `Crie uma nova senha na Stark: ${link} (vale por 1 hora; se não foi você, ignore)` }),
    });
    if (!res.ok) console.error('[reset] envio falhou', res.status);
  } catch (e) { console.error('[reset]', e instanceof Error ? e.message : e); }
}

/** Troca a senha se o token for válido. Devolve true em caso de sucesso. */
export async function applyReset(env: Env, token: string, password: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  const h = await sha(token);
  const row = await env.DB.prepare('SELECT account_id,expires_at FROM password_resets WHERE token_hash=?').bind(h).first<{ account_id: string; expires_at: number }>();
  if (!row || row.expires_at < Date.now()) return false;
  const { salt, hash } = await hashPassword(password);
  const stmts = [
    env.DB.prepare('UPDATE accounts SET pass_salt=?, pass_hash=? WHERE id=?').bind(salt, hash, row.account_id),
    env.DB.prepare('DELETE FROM password_resets WHERE account_id=?').bind(row.account_id),
  ];
  await env.DB.batch(stmts);
  try { await env.DB.prepare('UPDATE accounts SET email_verified=1 WHERE id=?').bind(row.account_id).run(); } catch { /* migração 0009 ausente */ }
  return true;
}
