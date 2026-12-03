/* Assistente Stark: chat de dúvidas automático (base de conhecimento local, sem enviar dados a terceiros). */
(function () {
  var fab = document.getElementById('wa'); if (!fab) return;
  var WA = 'https://wa.me/5511918270427?text=';
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9$ ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  var STOP = 'a o as os um uma de do da dos das em no na nos nas por para pra com sem e ou que eu meu minha meus minhas voce vc se ao aos como qual quais quando onde ser tem ter posso pode fazer faco e ja la ai isso essa esse isto mais muito so tambem sobre me te nao sim'.split(' ');
  var SYN = { preco: 'valor custo mensalidade', valor: 'preco', quanto: 'preco', custa: 'preco', assinar: 'assinatura plano', assinatura: 'plano', pagar: 'pagamento', pagamento: 'pix cartao', cobranca: 'pagamento', cancelar: 'cancelamento', cancela: 'cancelamento', ganhar: 'comissao', indicar: 'indicacao', indique: 'indicacao', afiliado: 'indicacao', sacar: 'saque', retirar: 'saque', loja: 'mercadolivre', ml: 'mercadolivre', 'mercado': 'mercadolivre', conectar: 'conexao', conecto: 'conexao', vincular: 'conexao', importar: 'importacao', importo: 'importacao', adicionar: 'importacao', publicar: 'publicacao', anunciar: 'publicacao', anuncio: 'publicacao', pedido: 'pedidos', venda: 'pedidos', vendas: 'pedidos', entrega: 'rastreamento', rastrear: 'rastreamento', codigo: 'rastreamento', estoque: 'estoque', fornecedor: 'fornecedores', senha: 'senha', login: 'entrar', sair: 'logout', email: 'email', notificacao: 'notificacoes', aviso: 'notificacoes', lucro: 'margem', margem: 'lucro', calcular: 'calculadora', pergunta: 'perguntas', responder: 'resposta', avaliacao: 'avaliacoes', suporte: 'ajuda', atendimento: 'ajuda', humano: 'ajuda', whatsapp: 'ajuda', zap: 'ajuda' };
  var KB = [
    { k: 'o que e stark plataforma funciona como comeca vender dropshipping', q: 'Como a Stark funciona?', a: 'A Stark ajuda você a vender no **Mercado Livre sem ter estoque**.\n1. Você conecta sua conta do Mercado Livre.\n2. Escolhe produtos em alta de fornecedores bem avaliados (ou importa por link).\n3. A Stark monta o anúncio com fotos, título e descrição e publica na sua conta.\n4. Você acompanha pedidos e rastreamento no painel e finaliza a compra com o fornecedor.', go: [['Buscar produtos', '#fornecedores']] },
    { k: 'preco plano planos assinatura mensalidade quanto custa valores start pro escala', q: 'Quanto custa e quais são os planos?', a: 'São 3 planos mensais:\n• **Start** R$ 49,90: até 30 produtos.\n• **Pro** R$ 97,90: até 150 produtos, resposta automática a perguntas, avaliações e faturamento em tempo real.\n• **Escala** R$ 197,90: catálogo sem limite e suporte prioritário.\nOs recursos de operação são os mesmos; muda o limite de catálogo e a automação.', go: [['Ver planos', '#planos']] },
    { k: 'pagamento pix cartao pagar forma cobranca renovacao', q: 'Como pago a assinatura?', a: 'Você paga por **Pix ou cartão de crédito** na hora de assinar. No Pix, você paga o primeiro mês e, nos seguintes, enviamos o link de renovação por e-mail. No cartão, a cobrança é recorrente.', go: [['Escolher plano', '#planos']] },
    { k: 'cancelamento cancelar plano trocar mudar upgrade downgrade', q: 'Posso cancelar ou trocar de plano?', a: 'Pode **cancelar quando quiser**. A troca de um plano ativo é feita pelo nosso suporte: chame no WhatsApp informando o plano que deseja.', wa: 'Olá! Quero trocar/cancelar meu plano da Stark.' },
    { k: 'estoque proprio comprar guardar precisa ter', q: 'Preciso ter estoque?', a: 'Não. Você não compra nem guarda nada antes da venda. A Stark organiza o pedido e mostra os dados para a compra (endereço do cliente, link do fornecedor e status). Você finaliza a compra com o fornecedor.' },
    { k: 'conexao mercadolivre conectar conta integracao autorizar', q: 'Como conecto o Mercado Livre?', a: 'Vá em **Integrações > Mercado Livre** e toque em "Conectar Mercado Livre". Entre na sua conta, autorize a Stark e você volta ao painel já conectado. Precisa de plano ativo para conectar.', go: [['Abrir Integrações', '#integracoes']] },
    { k: 'desconectar mercadolivre remover conta trocar', q: 'Como desconecto minha conta?', a: 'Em **Integrações > Mercado Livre**, abra o menu "⋯" e escolha Desconectar. A publicação, o estoque e o rastreamento ficam pausados até você reconectar.', go: [['Abrir Integrações', '#integracoes-mercadolivre']] },
    { k: 'importacao importar produto link codigo mlb montar rascunho', q: 'Como importo um produto?', a: 'Em **Meus produtos > Importar produtos** você tem 3 caminhos: colar o link/código MLB do anúncio, escolher entre os produtos em alta ou usar o modo Automático por nicho. A Stark monta o produto com fotos, título e descrição originais.', go: [['Meus produtos', '#produtos'], ['Produtos em alta', '#fornecedores']] },
    { k: 'publicacao publicar anuncio mercadolivre revisar editar', q: 'Como publico um anúncio?', a: 'Importe o produto, revise título, descrição e preço em **Meus produtos** e clique em Publicar. Ele vai direto para a sua conta do Mercado Livre. O preço de venda sempre fica sob seu controle.', go: [['Meus produtos', '#produtos']] },
    { k: 'limite produtos rascunhos catalogo quantos', q: 'Os rascunhos contam no limite?', a: 'Sim. Produtos importados, mesmo antes de publicar, contam no limite de catálogo do seu plano (30 no Start, 150 no Pro, ilimitado no Escala).' },
    { k: 'pedidos rastreamento entrega codigo status acompanhar', q: 'Como acompanho pedidos e entregas?', a: 'Em **Rastreamento** você vê cada venda paga com foto do produto, status, código e previsão de entrega do Mercado Livre, com atualização enquanto a tela está aberta. Você também recebe notificações e e-mails de pedido confirmado e entregue.', go: [['Rastreamento', '#pedidos']] },
    { k: 'notificacoes sino email aviso alerta', q: 'Como funcionam as notificações?', a: 'O **sino** no topo mostra avisos de pedido confirmado e entregue. Eles também chegam por e-mail. Em **Minha conta** você escolhe se quer receber os e-mails de operação (avisos de cobrança e segurança sempre são enviados).', go: [['Minha conta', '#conta']] },
    { k: 'monitor preco estoque fornecedor variacao automatico sincronizar', q: 'O preço do fornecedor muda sozinho no meu anúncio?', a: 'Não. A Stark **mostra a variação de custo** e a última consulta em **Preços e estoque**, e você decide quando ajustar seu preço. Se quiser, ative o estoque automático para enviar a quantidade ao anúncio publicado.', go: [['Preços e estoque', '#monitor']] },
    { k: 'calculadora margem lucro preco venda taxa tarifa imposto frete', q: 'Como calculo meu lucro?', a: 'Use a **Calculadora mágica**: ela mostra o lucro final de cada produto seu já descontando tarifa, impostos, frete e custos. Você ajusta as taxas reais e ainda pode simular o preço ideal de um produto novo.', go: [['Calculadora mágica', '#calculadora']] },
    { k: 'fornecedores verificados avaliados nota qualidade escolher', q: 'Como escolho um bom fornecedor?', a: 'Em **Buscar produtos** a Stark mostra só fornecedores bem avaliados, com nível MercadoLíder, % de avaliações positivas e vendas. Em **Meus fornecedores** você guarda os seus e em **Minhas avaliações** registra notas sobre cada um.', go: [['Buscar produtos', '#fornecedores'], ['Meus fornecedores', '#meus']] },
    { k: 'perguntas resposta automatica compradores atendimento responder', q: 'Como respondo perguntas dos compradores?', a: 'Em **Atendimento** a Stark sugere respostas para as perguntas. No plano **Pro e Escala** você também pode ativar a resposta automática e receber sugestões para avaliações.', go: [['Atendimento', '#atendimento']] },
    { k: 'avaliacoes reviews sugeridas nota cliente', q: 'Como funcionam as avaliações?', a: 'No plano Pro e Escala a Stark prepara **sugestões de resposta** para avaliações, e você copia e revisa antes de usar. Para registrar sua nota de cada fornecedor, use a área Minhas avaliações.', go: [['Minhas avaliações', '#avaliacoes']] },
    { k: 'indicacao comissao ganhar link amigos 50', q: 'Como funciona o Indique e ganhe?', a: 'Você recebe **50% de cada mensalidade paga** por quem entrar pelo seu link, enquanto a pessoa continuar assinando. O cadastro fica ligado a você por 30 dias após o clique. Pegue seu link em Indique e ganhe.', go: [['Indique e ganhe', '#indique']] },
    { k: 'saque sacar comissao pix minimo receber dinheiro indicacao', q: 'Como saco minhas comissões?', a: 'Em **Indique e ganhe** salve sua chave Pix e clique em Sacar. O saque mínimo é **R$ 20,00** e o pagamento é feito por Pix em até 2 dias úteis.', go: [['Indique e ganhe', '#indique']] },
    { k: 'shopee shopify nuvemshop amazon outras plataformas canais integracao', q: 'Quais canais de venda a Stark conecta?', a: 'Hoje, o **Mercado Livre**. Shopee, Shopify, Nuvemshop e Amazon estão **em liberação**: você pode pedir a conexão pelo WhatsApp na página de cada app.', go: [['Ver aplicativos', '#integracoes']] },
    { k: 'afiliada mercadolivre oficial independente marca', q: 'A Stark é do Mercado Livre?', a: 'Não. A Stark é **independente**. Você conecta sua conta pela integração oficial do Mercado Livre, e as marcas pertencem aos respectivos donos.' },
    { k: 'previa modo plano ativo assinatura liberar conectar usar', q: 'O que é o modo prévia?', a: 'Sem plano ativo você conhece o painel em **modo prévia**: dá para olhar as áreas, mas para conectar contas e usar os recursos é preciso assinar um plano.', go: [['Escolher plano', '#planos']] },
    { k: 'senha alterar trocar conta perfil nome email dados', q: 'Como altero minha senha ou dados?', a: 'Em **Minha conta** você edita seu nome, troca a senha (você recebe um e-mail de confirmação) e controla as preferências de e-mail.', go: [['Minha conta', '#conta']] },
    { k: 'ajuda suporte falar atendente humano equipe problema erro bug contato', q: 'Quero falar com a equipe', a: 'Claro. Nossa equipe atende pelo WhatsApp e ajuda a configurar sua operação.', wa: 'Olá! Preciso de ajuda com a Stark.' },
    { k: 'seguranca dados privacidade lgpd seguro', q: 'Meus dados estão seguros?', a: 'Seus dados ficam só na sua conta e são usados para operar catálogo, pedidos e atendimento. A conexão com o Mercado Livre usa a autorização oficial, e você pode desconectar quando quiser.' },
    { k: 'nicho piloto automatico automatico importar varios quantidade', q: 'O que é o modo Automático?', a: 'Em **Importar produtos > Automático** você informa o nicho, a quantidade e a margem, e a Stark importa os mais vendidos dos melhores fornecedores. Você pode publicar direto ou revisar antes.', go: [['Meus produtos', '#produtos']] }
  ];
  KB.forEach(function (e) { e.t = norm(e.k).split(' '); e.n = norm(e.q); });
  var HELLO = /^(oi|ola|ola+|bom dia|boa tarde|boa noite|hey|e ai|opa)\b/, THANKS = /\b(obrigad|valeu|thanks|show|perfeito|entendi)/;
  function expand(tokens) { var out = tokens.slice(); tokens.forEach(function (t) { if (SYN[t]) SYN[t].split(' ').forEach(function (x) { out.push(x); }); }); return out; }
  function stem(t) { return t.length > 5 ? t.replace(/(mente|coes|cao|oes|ar|er|ir|ando|endo|indo|ado|ido|s)$/, '') : t.replace(/s$/, ''); }
  function answer(text) {
    var n = norm(text); if (!n) return null;
    if (HELLO.test(n) && n.split(' ').length <= 3) return { a: 'Olá! Sou o assistente da Stark. Pergunte sobre planos, importação de produtos, pedidos, indicação ou conexão com o Mercado Livre.', chips: true };
    if (THANKS.test(n) && n.split(' ').length <= 4) return { a: 'Por nada! Se surgir outra dúvida, é só chamar.', chips: true };
    var toks = expand(n.split(' ').filter(function (t) { return t && STOP.indexOf(t) < 0; })), best = null, bs = 0, second = 0;
    KB.forEach(function (e) {
      var s = 0; toks.forEach(function (t) { var st = stem(t); e.t.forEach(function (k) { if (k === t) s += 2; else if (st.length > 3 && stem(k) === st) s += 1.5; else if (st.length > 4 && (k.indexOf(st) === 0 || st.indexOf(stem(k)) === 0 && stem(k).length > 3)) s += 1; }); });
      if (n.indexOf(e.n.slice(0, 14)) > -1) s += 4;
      s = s / Math.sqrt(e.t.length / 6 + 1);
      if (s > bs) { second = bs; bs = s; best = e; } else if (s > second) second = s;
    });
    if (best && bs >= 2.2) return { e: best, a: best.a, related: related(best) };
    return null;
  }
  function related(e) { return KB.filter(function (x) { return x !== e && x.t.some(function (t) { return e.t.indexOf(t) > -1 && t.length > 4; }); }).slice(0, 2); }
  var PAGE = { inicio: [2, 5, 11], fornecedores: [7, 15, 0], produtos: [7, 8, 9], monitor: [12, 9, 13], pedidos: [10, 11, 4], atendimento: [16, 17, 24], avaliacoes: [17, 15, 24], calculadora: [13, 7, 1], meus: [15, 14, 7], integracoes: [5, 18, 6], 'integracoes-mercadolivre': [5, 6, 19], indique: [17, 18, 1], planos: [1, 2, 3], conta: [22, 11, 3], configuracoes: [22, 1, 5] };
  function starters() { var h = (location.hash || '#inicio').slice(1), ids = PAGE[h] || [0, 1, 7]; var base = [0, 1].concat(ids).filter(function (v, i, a) { return a.indexOf(v) === i; }); return base.slice(0, 4).map(function (i) { return KB[i]; }); }
  function md(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }

  fab.innerHTML = '<div class="bt-tease" id="btt"><b>Olá! Posso ajudar?</b><span>Tire dúvidas sobre a plataforma.</span></div>' +
    '<div class="bt" id="bt" role="dialog" aria-label="Assistente Stark" aria-hidden="true"><div class="bt-h"><span class="bt-av"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/></svg></span><div><b>Assistente Stark</b><small><i></i>Responde na hora</small></div><button type="button" class="bt-x" aria-label="Fechar chat">×</button></div>' +
    '<div class="bt-b" id="btb" aria-live="polite"></div><div class="bt-c" id="btc"></div>' +
    '<form class="bt-f" id="btf"><input id="bti" type="text" maxlength="200" placeholder="Digite sua dúvida" autocomplete="off" aria-label="Sua dúvida"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></div>' +
    '<button class="bt-btn" id="btn" type="button" aria-label="Abrir assistente" aria-expanded="false"><svg class="bt-i1" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg><svg class="bt-i2" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  fab.className = 'bt-fab'; fab.removeAttribute('id'); fab.id = 'wa';
  var panel = fab.querySelector('#bt'), body = fab.querySelector('#btb'), chips = fab.querySelector('#btc'), inp = fab.querySelector('#bti'), btn = fab.querySelector('#btn'), tease = fab.querySelector('#btt'), started = false, hist = [];
  try { hist = JSON.parse(sessionStorage.getItem('stark-bot') || '[]'); } catch (e) {}
  function save() { try { sessionStorage.setItem('stark-bot', JSON.stringify(hist.slice(-30))); } catch (e) {} }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function bubble(who, html, extra) { var d = document.createElement('div'); d.className = 'bt-m ' + who; d.innerHTML = '<div>' + html + '</div>' + (extra || ''); body.appendChild(d); scroll(); return d; }
  function actions(e) { var h = ''; (e.go || []).forEach(function (g) { h += '<a class="bt-go" href="' + g[1] + '">' + g[0] + ' →</a>'; }); if (e.wa) h += '<a class="bt-go wa" target="_blank" rel="noopener" href="' + WA + encodeURIComponent(e.wa) + '">Chamar no WhatsApp</a>'; return h ? '<div class="bt-ac">' + h + '</div>' : ''; }
  function setChips(list) { chips.innerHTML = list.map(function (e) { return '<button type="button" data-q="' + e.q.replace(/"/g, '&quot;') + '">' + e.q + '</button>'; }).join(''); }
  function reply(text) {
    var r = answer(text), t = document.createElement('div'); t.className = 'bt-m bot'; t.innerHTML = '<div class="bt-ty"><i></i><i></i><i></i></div>'; body.appendChild(t); scroll(); chips.innerHTML = '';
    setTimeout(function () {
      if (r && r.e) { t.innerHTML = '<div>' + md(r.a) + '</div>' + actions(r.e); hist.push(['b', r.a, r.e.go || null, r.e.wa || null]); setChips(r.related.length ? r.related : starters().slice(0, 3)); }
      else if (r) { t.innerHTML = '<div>' + md(r.a) + '</div>'; hist.push(['b', r.a]); setChips(starters()); }
      else { var msg = 'Não encontrei essa resposta por aqui. Nossa equipe pode te ajudar no WhatsApp, já com a sua pergunta.'; t.innerHTML = '<div>' + md(msg) + '</div>' + actions({ wa: 'Olá! Tenho uma dúvida sobre a Stark: ' + text }); hist.push(['b', msg, null, 'Olá! Tenho uma dúvida sobre a Stark: ' + text]); setChips(starters()); }
      save(); scroll();
    }, 550 + Math.min(600, String(text).length * 8));
  }
  function ask(text) { text = String(text || '').trim(); if (!text) return; bubble('me', md(text)); hist.push(['m', text]); save(); reply(text); }
  function start() {
    if (started) return; started = true;
    if (hist.length) { hist.forEach(function (h) { if (h[0] === 'm') bubble('me', md(h[1])); else bubble('bot', md(h[1]), actions({ go: h[2], wa: h[3] })); }); setChips(starters()); return; }
    bubble('bot', 'Olá! Sou o assistente da Stark. Respondo dúvidas sobre planos, produtos, pedidos, indicação e conexão com o Mercado Livre.'); hist.push(['b', 'Olá! Sou o assistente da Stark. Respondo dúvidas sobre planos, produtos, pedidos, indicação e conexão com o Mercado Livre.']);
    setTimeout(function () { bubble('bot', 'Escolha uma pergunta abaixo ou escreva a sua.'); setChips(starters()); }, 450);
  }
  function open(v) { fab.classList.toggle('open', v); panel.setAttribute('aria-hidden', v ? 'false' : 'true'); btn.setAttribute('aria-expanded', v ? 'true' : 'false'); if (v) { start(); tease.classList.remove('on'); if (window.innerWidth > 700) setTimeout(function () { inp.focus(); }, 250); scroll(); } }
  btn.onclick = function () { open(!fab.classList.contains('open')); };
  fab.querySelector('.bt-x').onclick = function () { open(false); };
  fab.querySelector('#btf').onsubmit = function (e) { e.preventDefault(); var v = inp.value; inp.value = ''; ask(v); };
  chips.onclick = function (e) { var b = e.target.closest('[data-q]'); if (b) ask(b.dataset.q); };
  body.onclick = function (e) { if (e.target.closest('a.bt-go:not(.wa)') && window.innerWidth < 700) open(false); };
  var hv; btn.onmouseenter = function () { if (fab.classList.contains('open') || window.matchMedia('(hover:none)').matches) return; clearTimeout(hv); tease.classList.add('on'); };
  fab.onmouseleave = function () { hv = setTimeout(function () { tease.classList.remove('on'); }, 250); };
  tease.onclick = function () { open(true); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fab.classList.contains('open')) open(false); });
  document.addEventListener('click', function (e) { if (fab.classList.contains('open') && window.innerWidth < 700 && !fab.contains(e.target)) open(false); });
})();
