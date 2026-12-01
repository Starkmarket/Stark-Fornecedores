import type { Env } from './ml.ts';
import { notify } from './notify.ts';

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');

/** Navegador + sistema, de forma coarse (sem IP) para evitar falsos avisos em redes móveis. */
export function describeDevice(ua: string): string {
  const os = /Windows/i.test(ua) ? 'Windows' : /iPhone|iPad|iOS/i.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Sistema desconhecido';
  const br = /Edg\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /Firefox\//i.test(ua) ? 'Firefox' : /Chrome\//i.test(ua) ? 'Chrome' : /Safari\//i.test(ua) ? 'Safari' : 'Navegador desconhecido';
  return `${br} em ${os}`;
}

/** Registra o dispositivo. O primeiro de uma conta não gera aviso; os seguintes, sim. Nunca lança erro. */
export async function trackDevice(env: Env, req: Request, acct: string): Promise<void> {
  try {
    const device = describeDevice(req.headers.get('user-agent') ?? '');
    const fp = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${acct}|${device}`))).slice(0, 32);
    const now = Date.now();
    const had = await env.DB.prepare('SELECT COUNT(*) n FROM known_devices WHERE account_id=?').bind(acct).first<{ n: number }>();
    const seen = await env.DB.prepare('SELECT 1 FROM known_devices WHERE account_id=? AND fp=?').bind(acct, fp).first();
    if (seen) { await env.DB.prepare('UPDATE known_devices SET last_seen=? WHERE account_id=? AND fp=?').bind(now, acct, fp).run(); return; }
    await env.DB.prepare('INSERT OR IGNORE INTO known_devices(account_id,fp,first_seen,last_seen) VALUES (?,?,?,?)').bind(acct, fp, now, now).run();
    if ((had?.n ?? 0) > 0) await notify(env, acct, 'new_login', { ref: fp, data: { device, country: req.headers.get('cf-ipcountry') ?? '', when: now } });
  } catch { /* tabela ausente (migração 0014) */ }
}
