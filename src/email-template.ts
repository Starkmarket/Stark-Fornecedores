const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export interface EmailParts {
  appUrl: string;
  preheader: string;
  title: string;
  /** Parágrafos já escapados (HTML simples). */
  body: string[];
  button?: string;
  link?: string;
  /** Linhas de resumo (rótulo, valor), já escapadas. */
  rows?: [string, string][];
  note: string;
  /** Link para parar de receber e-mails não essenciais. */
  unsubscribe?: string;
}

/** Estilo transacional limpo (inspirado nos e-mails da Stripe): fundo branco, logo escura no topo, texto à esquerda. */
export function emailHtml(p: EmailParts): string {
  const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  const logo = `${p.appUrl}/stark-logo-dark.png`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(p.title)}</title></head>
<body style="margin:0;padding:0;background:#F6F8FB;${font}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#F6F8FB">${esc(p.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F8FB"><tr><td align="center" style="padding:40px 16px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
  <tr><td style="padding:0 4px 24px"><a href="${p.appUrl}" style="text-decoration:none"><img src="${logo}" width="96" alt="Stark" style="display:block;border:0;outline:none;height:auto;width:96px;color:#0B1B3A;font:700 22px/1 Arial,sans-serif"></a></td></tr>
  <tr><td style="background:#FFFFFF;border:1px solid #E3E8EF;border-radius:8px;padding:36px 32px;${font};color:#0B1B3A">
   <h1 style="margin:0 0 20px;font-size:22px;line-height:1.3;font-weight:600;letter-spacing:-.01em;color:#0B1B3A">${esc(p.title)}</h1>
   ${p.body.map((t) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3C4A66">${t}</p>`).join('')}
   ${p.rows?.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border:1px solid #E3E8EF;border-radius:6px;border-collapse:separate">${p.rows.map(([k, v], i) => `<tr><td style="padding:12px 16px;font-size:13.5px;color:#6B7A99;${i ? 'border-top:1px solid #E3E8EF;' : ''}">${k}</td><td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#0B1B3A;${i ? 'border-top:1px solid #E3E8EF;' : ''}">${v}</td></tr>`).join('')}</table>` : ''}
   ${p.link && p.button ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 28px"><tr><td align="center" bgcolor="#2563EB" style="background:#2563EB;border-radius:6px"><a href="${p.link}" style="display:block;padding:15px 22px;color:#FFFFFF;text-decoration:none;font:600 15px/1.2 Arial,sans-serif">${esc(p.button)}</a></td></tr></table>` : ''}
   <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#3C4A66">${p.note}</p>
   ${p.link ? `<div style="border-top:1px solid #E3E8EF;padding-top:18px;font-size:12.5px;line-height:1.6;color:#6B7A99">Se o botão não funcionar, copie este link no navegador:<br><a href="${p.link}" style="color:#2459C7;word-break:break-all;text-decoration:none">${esc(p.link)}</a></div>` : ''}
  </td></tr>
  <tr><td style="padding:22px 4px 0;${font};font-size:12px;line-height:1.6;color:#6B7A99">Stark Fornecedores · <a href="${p.appUrl}" style="color:#6B7A99">starkdrop.online</a><br>Você recebeu este e-mail porque este endereço foi usado na Stark. Se não foi você, pode ignorar esta mensagem.${p.unsubscribe ? `<br><a href="${p.unsubscribe}" style="color:#6B7A99">Parar de receber e-mails como este</a>` : ''}</td></tr>
 </table>
</td></tr></table></body></html>`;
}
