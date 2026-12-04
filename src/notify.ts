import type { Env } from './ml.ts';
import { emailHtml } from './email-template.ts';
import { planById } from './plans.ts';
import { makeCookie } from './session.ts';
import { pushApps } from './apps.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const brl = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
const dateBR = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: 'long', year: 'numeric' });

export type MailKind = 'paid' | 'renewed' | 'renewal_due' | 'payment_failed' | 'expired' | 'canceled'
  | 'welcome' | 'password_changed' | 'no_ml' | 'no_import' | 'abandoned' | 'ml_expired' | 'cost_up' | 'out_of_stock' | 'weekly' | 'limit' | 'new_login' | 'order_new' | 'order_problem' | 'order_delivered' | 'referral_paid';
/** E-mails não essenciais: respeitam "parar de receber". */
const OPTIONAL = new Set<MailKind>(['no_ml', 'no_import', 'abandoned', 'cost_up', 'out_of_stock', 'weekly', 'limit', 'order_new', 'order_problem', 'order_delivered']);

interface Ctx { plan?: string; method?: string; paidUntil?: number | null; renewalUrl?: string | null; ref?: string; data?: Record<string, string | number> }

export async function unsubscribeUrl(env: Env, acct: string): Promise<string> {
  return `${env.APP_URL}/api/unsubscribe?t=${encodeURIComponent(await makeCookie(env.SESSION_SECRET, `unsub:${acct}`, 60 * 60 * 24 * 400))}`;
}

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


/** Notificação dentro do painel (sino). Independe de e-mail e de "parar de receber". Nunca lança erro. */
function noteFor(kind: MailKind, ctx: Ctx): { title: string; body: string; link: string } | null {
  const d = ctx.data ?? {};
  const prod = String(d.title ?? 'um produto');
  const ord = `${prod}${d.qty ? ` ×${d.qty}` : ''}${d.amount ? ` · ${brl(Number(d.amount) * 100)}` : ''}${d.id ? ` · #${d.id}` : ''}`;
  switch (kind) {
    case 'order_new': return { title: 'Pedido confirmado', body: ord, link: '#pedidos' };
    case 'order_delivered': return { title: 'Pedido entregue', body: ord, link: '#pedidos' };
    case 'order_problem': return { title: 'Atenção a um pedido', body: `${ord} ${String(d.reason ?? 'teve um problema')}`.trim(), link: '#pedidos' };
    case 'referral_paid': return { title: 'Comissão de indicação', body: `Você ganhou ${brl(Number(d.amount ?? 0) * 100)} com uma indicação.`, link: '#indique' };
    case 'paid': return { title: 'Pagamento confirmado', body: 'Sua assinatura está ativa.', link: '#planos' };
    case 'renewed': return { title: 'Assinatura renovada', body: 'Sua assinatura continua ativa.', link: '#planos' };
    case 'renewal_due': return { title: 'Renove sua assinatura', body: 'Pague a renovação para manter o acesso.', link: '#planos' };
    case 'payment_failed': return { title: 'Cobrança não aprovada', body: 'Atualize a forma de pagamento.', link: '#planos' };
    case 'expired': return { title: 'Assinatura suspensa', body: 'Regularize o pagamento para voltar a usar.', link: '#planos' };
    case 'cost_up': return { title: 'Custo de produto subiu', body: prod, link: '#monitor' };
    case 'out_of_stock': return { title: 'Produto sem estoque', body: prod, link: '#monitor' };
    case 'ml_expired': return { title: 'Reconecte o Mercado Livre', body: 'A conexão expirou. Reconecte em Integrações.', link: '#integracoes' };
    case 'limit': return { title: 'Perto do limite do plano', body: 'Seu catálogo está quase cheio.', link: '#planos' };
    default: return null;
  }
}
async function addNote(env: Env, acct: string, kind: MailKind, ctx: Ctx): Promise<boolean> {
  try {
    const n = noteFor(kind, ctx); if (!n) return false;
    const ref = ctx.ref ?? (ctx.paidUntil ? new Date(ctx.paidUntil).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
    const r = await env.DB.prepare('INSERT OR IGNORE INTO notifications(id,account_id,kind,ref,title,body,link,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(), acct, kind, ref, n.title, n.body.slice(0, 300), n.link, Date.now()).run();
    return r.meta.changes > 0;
  } catch { return false; /* tabela ainda não migrada */ }
}

/** Envia o e-mail de cobrança uma única vez por (conta, tipo, referência). Nunca lança erro. */
export async function notify(env: Env, acct: string, kind: MailKind, ctx: Ctx = {}): Promise<void> {
  if (await addNote(env, acct, kind, ctx)) await pushApps(env, acct, kind, noteFor(kind, ctx));
  if (!env.RESEND_API_KEY) return;
  try {
    const a = await env.DB.prepare('SELECT name,email FROM accounts WHERE id=?').bind(acct).first<{ name: string; email: string }>();
    if (!a?.email) return;
    if (OPTIONAL.has(kind)) {
      try { const o = await env.DB.prepare('SELECT mail_optout o FROM accounts WHERE id=?').bind(acct).first<{ o: number }>(); if (o?.o === 1) return; } catch { /* coluna ausente */ }
    }
    const ref = ctx.ref ?? (kind === 'paid' ? new Date().toISOString().slice(0, 7) : ctx.paidUntil ? new Date(ctx.paidUntil).toISOString().slice(0, 10) : 'x');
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
    const unsub = OPTIONAL.has(kind) ? await unsubscribeUrl(env, acct) : undefined;
    const m = (o: { subject: string; pre: string; title: string; body: string[]; rows?: [string, string][]; button?: string; link?: string; note: string; text: string }) =>
      send(env, a.email, o.subject, emailHtml({ appUrl: app, preheader: o.pre, title: o.title, body: o.body, rows: o.rows, button: o.button, link: o.link, note: o.note, unsubscribe: unsub }), o.text);
    if (kind === 'paid') await m({ subject: 'Pagamento confirmado · Stark', pre: 'Sua assinatura da Stark está ativa.', title: 'Pagamento confirmado', body: [`Oi, ${first}! Recebemos o seu pagamento e a sua assinatura está ativa.`], rows: [...rows, ...(next ? [['Próxima cobrança', next] as [string, string]] : [])], button: 'Acessar o painel', link: `${app}/painel/`, note: 'Guarde este e-mail como comprovante da assinatura.', text: `Pagamento confirmado. Acesse seu painel: ${app}/painel/` });
    else if (kind === 'renewed') await m({ subject: 'Assinatura renovada · Stark', pre: 'Sua assinatura foi renovada.', title: 'Assinatura renovada', body: [`Oi, ${first}! Sua assinatura da Stark foi renovada e continua ativa.`], rows: [...rows, ...(next ? [['Próxima cobrança', next] as [string, string]] : [])], button: 'Acessar o painel', link: `${app}/painel/`, note: 'Obrigado por continuar com a Stark.', text: `Assinatura renovada. Próxima cobrança: ${next}.` });
    else if (kind === 'renewal_due') await m({ subject: 'Renove sua assinatura · Stark', pre: 'Pague a renovação para manter o acesso.', title: 'Renove sua assinatura', body: [`Oi, ${first}! Sua assinatura da Stark vence${next ? ` em <b>${next}</b>` : ' em breve'}.`, 'Pague a renovação para manter o acesso sem interrupções.'], rows, button: 'Pagar renovação', link: ctx.renewalUrl || `${app}/painel/`, note: 'Se você já pagou, ignore este e-mail.', text: `Renove sua assinatura: ${ctx.renewalUrl || app + '/painel/'}` });
    else if (kind === 'payment_failed') await m({ subject: 'Não conseguimos cobrar seu pagamento · Stark', pre: 'A cobrança da sua assinatura não foi aprovada.', title: 'Cobrança não aprovada', body: [`Oi, ${first}! A cobrança da sua assinatura da Stark não foi aprovada.`, 'Isso costuma acontecer por limite, cartão vencido ou bloqueio do banco. Atualize a forma de pagamento para manter o acesso.'], rows, button: 'Atualizar pagamento', link: `${app}/comecar/`, note: 'Se o problema continuar, fale com o seu banco ou use o Pix.', text: `Cobrança não aprovada. Atualize o pagamento: ${app}/comecar/` });
    else if (kind === 'expired') await m({ subject: 'Assinatura suspensa por falta de pagamento · Stark', pre: 'Regularize o pagamento para voltar a usar a Stark.', title: 'Assinatura suspensa', body: [`Oi, ${first}! Não identificamos o pagamento da sua assinatura e o acesso foi suspenso.`, 'Seus dados continuam guardados. Regularize o pagamento para voltar a usar a Stark.'], rows, button: 'Regularizar pagamento', link: `${app}/comecar/`, note: 'Se você já pagou, aguarde alguns minutos ou fale com a gente.', text: `Assinatura suspensa. Regularize: ${app}/comecar/` });
    else if (kind === 'canceled') await m({ subject: 'Assinatura cancelada · Stark', pre: 'Sua assinatura foi cancelada.', title: 'Assinatura cancelada', body: [`Oi, ${first}! Sua assinatura da Stark foi cancelada.`, next ? `Você mantém o acesso até <b>${next}</b>.` : 'Não haverá novas cobranças.'], rows, button: 'Reativar assinatura', link: `${app}/comecar/`, note: 'Sentiremos sua falta. Você pode voltar quando quiser.', text: `Assinatura cancelada. Reative: ${app}/comecar/` });
    else if (kind === 'welcome') await m({ subject: 'Bem-vindo à Stark', pre: 'Seus primeiros passos para vender com a Stark.', title: 'Bem-vindo à Stark', body: [`Oi, ${first}! Sua conta está pronta. Para começar a vender, siga estes passos:`, '<b>1.</b> Conecte a sua conta do Mercado Livre.<br><b>2.</b> Importe o seu primeiro produto.<br><b>3.</b> Calcule a margem e publique.'], button: 'Abrir o painel', link: `${app}/painel/`, note: 'Você pode voltar ao painel a qualquer momento para continuar.', text: `Bem-vindo à Stark. Abra o painel: ${app}/painel/` });
    else if (kind === 'password_changed') await m({ subject: 'Sua senha foi alterada · Stark', pre: 'A senha da sua conta Stark foi alterada.', title: 'Senha alterada', body: [`Oi, ${first}! A senha da sua conta na Stark acabou de ser alterada.`, 'Se foi você, não precisa fazer nada. Se não reconhece essa alteração, crie uma nova senha agora para proteger a sua conta.'], button: 'Redefinir senha', link: `${app}/esqueci-senha/`, note: 'Por segurança, nunca pedimos a sua senha por e-mail.', text: `Sua senha foi alterada. Se não foi você, redefina: ${app}/esqueci-senha/` });
    else if (kind === 'no_ml') await m({ subject: 'Conecte o Mercado Livre para começar · Stark', pre: 'Falta conectar a sua conta do Mercado Livre.', title: 'Falta conectar o Mercado Livre', body: [`Oi, ${first}! Sua assinatura está ativa, mas a sua conta do Mercado Livre ainda não está conectada.`, 'A conexão leva menos de um minuto e libera a importação, o monitor de preços e o rastreamento.'], button: 'Conectar o Mercado Livre', link: `${app}/painel/`, note: 'Você pode desconectar quando quiser.', text: `Conecte o Mercado Livre: ${app}/painel/` });
    else if (kind === 'no_import') await m({ subject: 'Importe seu primeiro produto · Stark', pre: 'Sua conta está conectada. Falta o primeiro produto.', title: 'Importe o seu primeiro produto', body: [`Oi, ${first}! O Mercado Livre já está conectado. O próximo passo é importar um produto.`, 'Diga o nicho, escolha um anúncio de fornecedor e revise o preço com a calculadora de margem.'], button: 'Importar produto', link: `${app}/painel/`, note: 'Os produtos só são publicados quando você decidir.', text: `Importe seu primeiro produto: ${app}/painel/` });
    else if (kind === 'abandoned') await m({ subject: 'Falta pouco para ativar sua conta · Stark', pre: 'Sua conta está criada. Escolha um plano para começar.', title: 'Falta pouco para começar', body: [`Oi, ${first}! Você criou a sua conta na Stark, mas ainda não escolheu um plano.`, 'Escolha o plano, pague por Pix ou cartão e comece a configurar sua operação.'], button: 'Escolher plano', link: `${app}/comecar/`, note: 'Você confere tudo antes de contratar.', text: `Escolha seu plano: ${app}/comecar/` });
    else if (kind === 'ml_expired') await m({ subject: 'Reconecte o Mercado Livre · Stark', pre: 'A conexão com o Mercado Livre precisa ser renovada.', title: 'Reconecte o Mercado Livre', body: [`Oi, ${first}! A conexão da sua conta com o Mercado Livre expirou ou foi revogada.`, 'Enquanto isso, o estoque, o rastreamento e as respostas automáticas ficam pausados. Reconectar leva menos de um minuto.'], button: 'Reconectar', link: `${app}/painel/`, note: 'Seus produtos e dados continuam salvos.', text: `Reconecte o Mercado Livre: ${app}/painel/` });
    else if (kind === 'cost_up') { const d = ctx.data ?? {}; await m({ subject: 'O custo de um produto subiu · Stark', pre: 'Revise o preço de venda.', title: 'O custo de um produto subiu', body: [`Oi, ${first}! O fornecedor aumentou o custo de <b>${esc(String(d.title ?? 'um produto'))}</b>.`, 'Revise o preço de venda para não perder margem. Os demais produtos aparecem no monitor de preços.'], rows: [['Custo anterior', brl(Number(d.from ?? 0) * 100)], ['Custo atual', brl(Number(d.to ?? 0) * 100)]], button: 'Abrir o monitor', link: `${app}/painel/`, note: 'A Stark não altera o seu preço de venda sozinha.', text: `Custo subiu: ${d.title}. Revise no painel: ${app}/painel/` }); }
    else if (kind === 'out_of_stock') { const d = ctx.data ?? {}; await m({ subject: 'Produto sem estoque no fornecedor · Stark', pre: 'Um produto do seu catálogo ficou sem estoque.', title: 'Produto sem estoque', body: [`Oi, ${first}! <b>${esc(String(d.title ?? 'Um produto'))}</b> ficou sem estoque no fornecedor.`, 'Pause o anúncio ou escolha outro fornecedor para evitar vendas que você não consegue atender.'], button: 'Ver no painel', link: `${app}/painel/`, note: 'Com a sincronização de estoque ativada, o anúncio é atualizado automaticamente.', text: `Sem estoque: ${d.title}. Veja: ${app}/painel/` }); }
    else if (kind === 'weekly') { const d = ctx.data ?? {}; await m({ subject: 'Seu resumo da semana · Stark', pre: 'Produtos, pedidos e alertas dos últimos 7 dias.', title: 'Seu resumo da semana', body: [`Oi, ${first}! Veja como foi a sua operação nos últimos 7 dias.`], rows: [['Produtos no catálogo', String(d.products ?? 0)], ['Produtos publicados', String(d.published ?? 0)], ['Pedidos acompanhados', String(d.orders ?? 0)], ['Mudanças de custo', String(d.changes ?? 0)], ['Sem estoque', String(d.out ?? 0)]], button: 'Abrir o painel', link: `${app}/painel/`, note: 'Enviamos este resumo toda segunda-feira.', text: `Resumo da semana: ${d.products} produtos, ${d.orders} pedidos.` }); }
    else if (kind === 'limit') { const d = ctx.data ?? {}; await m({ subject: 'Você está perto do limite do plano · Stark', pre: 'Seu catálogo está quase cheio.', title: 'Perto do limite do plano', body: [`Oi, ${first}! Seu catálogo já usa <b>${d.used} de ${d.max}</b> produtos do plano ${esc(String(d.plan ?? ''))}.`, 'Produtos importados, mesmo antes de publicar, contam no limite. Para importar mais, mude para um plano maior.'], button: 'Ver planos', link: `${app}/painel/`, note: 'Você também pode liberar espaço removendo rascunhos que não vai usar.', text: `Catálogo em ${d.used}/${d.max}. Veja os planos: ${app}/painel/` }); }
    else if (kind === 'new_login') { const d = ctx.data ?? {}; await m({ subject: 'Novo acesso à sua conta · Stark', pre: 'Detectamos um acesso em um dispositivo novo.', title: 'Novo acesso à sua conta', body: [`Oi, ${first}! Sua conta da Stark foi acessada em um dispositivo que não reconhecemos.`], rows: [['Dispositivo', esc(String(d.device ?? ''))], ['Quando', esc(new Date(Number(d.when ?? Date.now())).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }))], ...(d.country ? [['País', esc(String(d.country))] as [string, string]] : [])], button: 'Não fui eu: redefinir senha', link: `${app}/esqueci-senha/`, note: 'Se foi você, pode ignorar este e-mail.', text: `Novo acesso à sua conta (${d.device}). Se não foi você, redefina a senha: ${app}/esqueci-senha/` }); }
    else if (kind === 'order_new') { const d = ctx.data ?? {}; await m({ subject: 'Pedido confirmado · Stark', pre: 'Há um novo pedido pago no seu Mercado Livre.', title: 'Pedido confirmado', body: [`Oi, ${first}! Você recebeu um pedido de <b>${esc(String(d.title ?? 'um produto'))}</b>.`, 'Abra o painel para ver os dados de entrega e comprar no fornecedor.'], rows: [['Pedido', `#${esc(String(d.id ?? ''))}`], ['Quantidade', String(d.qty ?? 1)], ['Valor', brl(Number(d.amount ?? 0) * 100)]], button: 'Ver pedido', link: `${app}/painel/`, note: 'A Stark organiza o pedido; você finaliza a compra com o fornecedor.', text: `Pedido confirmado #${d.id}: ${d.title}. Veja: ${app}/painel/` }); }
    else if (kind === 'order_delivered') { const d = ctx.data ?? {}; await m({ subject: 'Pedido entregue · Stark', pre: 'Um pedido foi entregue ao comprador.', title: 'Pedido entregue', body: [`Oi, ${first}! O pedido <b>#${esc(String(d.id ?? ''))}</b>${d.title ? ` (${esc(String(d.title))})` : ''} foi entregue ao comprador.`, 'O dinheiro da venda é liberado pelo Mercado Livre conforme as regras da sua conta.'], rows: [...(d.qty ? [['Quantidade', String(d.qty)] as [string, string]] : []), ...(d.amount ? [['Valor', brl(Number(d.amount) * 100)] as [string, string]] : [])], button: 'Ver pedido', link: `${app}/painel/#pedidos`, note: 'Você recebe este aviso uma vez por pedido.', text: `Pedido #${d.id} entregue. Veja: ${app}/painel/#pedidos` }); }
    else if (kind === 'order_problem') { const d = ctx.data ?? {}; await m({ subject: 'Atenção a um pedido · Stark', pre: 'Um pedido precisa da sua atenção.', title: 'Um pedido precisa da sua atenção', body: [`Oi, ${first}! O pedido <b>#${esc(String(d.id ?? ''))}</b> (${esc(String(d.title ?? ''))}) ${esc(String(d.reason ?? 'teve um problema'))}.`, 'Confira o pedido e entre em contato com o comprador ou com o fornecedor, se for preciso.'], button: 'Abrir pedidos', link: `${app}/painel/`, note: 'Você recebe este aviso uma vez por pedido.', text: `Pedido #${d.id} ${d.reason}. Veja: ${app}/painel/` }); }
  } catch (e) { console.error('[notify]', e instanceof Error ? e.message : e); }
}
