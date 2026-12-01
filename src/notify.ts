import type { Env } from './ml.ts';
import { emailHtml } from './email-template.ts';
import { planById } from './plans.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const brl = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
const dateBR = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: 'long', year: 'numeric' });

export type MailKind = 'paid' | 'renewed' | 'renewal_due' | 'payment_failed' | 'expired' | 'canceled';

interface Ctx { plan?: string; method?: string; paidUntil?: number | null; renewalUrl?: string | null }

async function send(env: Env, to: string, subject: string, html: string, text: string): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM || 'Stark <nao-responda@starkdrop.online>', to: [to], subject, html, text }),
    });
    if (!res.ok) console.error('[notify] envio falhou', res.status);
    return res.ok;
  } catch (e) { console.error('[notify]', e instanceof Error ? e.message : e); return false; }
}

/** Envia o e-mail de cobrança uma única vez por (conta, tipo, referência). Nunca lança erro. */
export async function notify(env: Env, acct: string, kind: MailKind, ctx: Ctx = {}): Promise<void> {
  try {
    const a = await env.DB.prepare('SELECT name,email FROM accounts WHERE id=?').bind(acct).first<{ name: string; email: string }>();
    if (!a?.email) return;
    const ref = kind === 'paid' ? new Date().toISOString().slice(0, 7) : ctx.paidUntil ? new Date(ctx.paidUntil).toISOString().slice(0, 10) : 'x';
    try {
      const ins = await env.DB.prepare('INSERT OR IGNORE INTO email_log(account_id,kind,ref,created_at) VALUES (?,?,?,?)').bind(acct, kind, ref, Date.now()).run();
      if (!ins.meta.changes) return;
    } catch { /* tabela ainda não migrada: envia mesmo assim */ }
    const first = esc(a.name.split(' ')[0] || 'olá');
    const plan = ctx.plan ? planById(ctx.plan) : undefined;
    const method = ctx.method === 'pix' ? 'Pix' : ctx.method === 'card' ? 'Cartão de crédito' : '';
    const next = ctx.paidUntil ? dateBR(ctx.paidUntil) : '';
    const rows: [string, string][] = [];
    if (plan) rows.push(['Plano', `Stark ${esc(plan.name)}`], ['Valor', `${brl(plan.price_cents)} / mês`]);
    if (method) rows.push(['Forma de pagamento', method]);
    const app = env.APP_URL;
    const m = (o: { subject: string; pre: string; title: string; body: string[]; rows?: [string, string][]; button?: string; link?: string; note: string; text: string }) =>
      send(env, a.email, o.subject, emailHtml({ appUrl: app, preheader: o.pre, title: o.title, body: o.body, rows: o.rows, button: o.button, link: o.link, note: o.note }), o.text);
    if (kind === 'paid') await m({ subject: 'Pagamento confirmado · Stark', pre: 'Sua assinatura da Stark está ativa.', title: 'Pagamento confirmado', body: [`Oi, ${first}! Recebemos o seu pagamento e a sua assinatura está ativa.`], rows: [...rows, ...(next ? [['Próxima cobrança', next] as [string, string]] : [])], button: 'Acessar o painel', link: `${app}/painel/`, note: 'Guarde este e-mail como comprovante da assinatura.', text: `Pagamento confirmado. Acesse seu painel: ${app}/painel/` });
    else if (kind === 'renewed') await m({ subject: 'Assinatura renovada · Stark', pre: 'Sua assinatura foi renovada.', title: 'Assinatura renovada', body: [`Oi, ${first}! Sua assinatura da Stark foi renovada e continua ativa.`], rows: [...rows, ...(next ? [['Próxima cobrança', next] as [string, string]] : [])], button: 'Acessar o painel', link: `${app}/painel/`, note: 'Obrigado por continuar com a Stark.', text: `Assinatura renovada. Próxima cobrança: ${next}.` });
    else if (kind === 'renewal_due') await m({ subject: 'Renove sua assinatura · Stark', pre: 'Pague a renovação para manter o acesso.', title: 'Renove sua assinatura', body: [`Oi, ${first}! Sua assinatura da Stark vence${next ? ` em <b>${next}</b>` : ' em breve'}.`, 'Pague a renovação para manter o acesso sem interrupções.'], rows, button: 'Pagar renovação', link: ctx.renewalUrl || `${app}/painel/`, note: 'Se você já pagou, ignore este e-mail.', text: `Renove sua assinatura: ${ctx.renewalUrl || app + '/painel/'}` });
    else if (kind === 'payment_failed') await m({ subject: 'Não conseguimos cobrar seu pagamento · Stark', pre: 'A cobrança da sua assinatura não foi aprovada.', title: 'Cobrança não aprovada', body: [`Oi, ${first}! A cobrança da sua assinatura da Stark não foi aprovada.`, 'Isso costuma acontecer por limite, cartão vencido ou bloqueio do banco. Atualize a forma de pagamento para manter o acesso.'], rows, button: 'Atualizar pagamento', link: `${app}/comecar/`, note: 'Se o problema continuar, fale com o seu banco ou use o Pix.', text: `Cobrança não aprovada. Atualize o pagamento: ${app}/comecar/` });
    else if (kind === 'expired') await m({ subject: 'Assinatura suspensa por falta de pagamento · Stark', pre: 'Regularize o pagamento para voltar a usar a Stark.', title: 'Assinatura suspensa', body: [`Oi, ${first}! Não identificamos o pagamento da sua assinatura e o acesso foi suspenso.`, 'Seus dados continuam guardados. Regularize o pagamento para voltar a usar a Stark.'], rows, button: 'Regularizar pagamento', link: `${app}/comecar/`, note: 'Se você já pagou, aguarde alguns minutos ou fale com a gente.', text: `Assinatura suspensa. Regularize: ${app}/comecar/` });
    else if (kind === 'canceled') await m({ subject: 'Assinatura cancelada · Stark', pre: 'Sua assinatura foi cancelada.', title: 'Assinatura cancelada', body: [`Oi, ${first}! Sua assinatura da Stark foi cancelada.`, next ? `Você mantém o acesso até <b>${next}</b>.` : 'Não haverá novas cobranças.'], rows, button: 'Reativar assinatura', link: `${app}/comecar/`, note: 'Sentiremos sua falta. Você pode voltar quando quiser.', text: `Assinatura cancelada. Reative: ${app}/comecar/` });
  } catch (e) { console.error('[notify]', e instanceof Error ? e.message : e); }
}
