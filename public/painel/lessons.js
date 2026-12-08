/* Tutoriais em vídeo animado, um por área do painel.
   Botão "Tutorial" no topo de cada área abre um player passo a passo (telas de exemplo + cursor).
   API: window.starkLessons.open('inicio'), .has('inicio'). */
(function () {
  'use strict';

  /* ---------- blocos das telas de exemplo ---------- */
  var ck = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var star = function (n) { var s = ''; for (var i = 0; i < 5; i++) s += '<i class="' + (i < n ? 'on' : '') + '">★</i>'; return '<span class="m-st">' + s + '</span>'; };
  var H = function (t, s) { return '<div class="m-h"><b>' + t + '</b>' + (s ? '<span>' + s + '</span>' : '') + '</div>'; };
  var K = function (l, v, d) { return '<div class="m-k"><small>' + l + '</small><b>' + v + '</b>' + (d ? '<em>' + d + '</em>' : '') + '</div>'; };
  var PH = { '#e8e8e6': 'bottle', '#dcdcda': 'headphones', '#e4e4e2': 'camera' };
  var IMG = function (c) { return '<i class="m-img" style="background-image:url(/shots/products/' + (PH[c] || 'bottle') + '.jpg)"></i>'; };
  var BTN = function (id, t, g) { return '<span class="m-btn' + (g ? ' g' : '') + '" id="' + id + '">' + t + '</span>'; };
  var TOAST = function (t) { return '<div class="m-toast rv">' + ck + t + '</div>'; };
  var IN = function (id, ph, txt) { return '<div class="m-in" id="' + id + '"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' + (txt ? '<span class="m-ty" style="--n:' + txt.length + '">' + txt + '</span>' : '<span class="m-ph">' + ph + '</span>') + '</div>'; };
  var BARS = function (a) { return '<div class="m-bars">' + a.map(function (h, i) { return '<u style="--h:' + h + '%;--d:' + (i * 55) + 'ms"></u>'; }).join('') + '</div>'; };
  var SW = function (id, on) { return '<span class="m-sw' + (on ? ' on' : '') + '" id="' + id + '"><i></i></span>'; };
  var PROD = function (id, c, t, p, extra) { return '<div class="m-p" id="' + id + '">' + IMG(c) + '<b>' + t + '</b><span>' + p + '</span>' + (extra || '') + '</div>'; };

  /* ---------- roteiros ----------
     t/d = legenda do passo. ui = tela de exemplo. tap = elemento que o cursor toca.
     Depois do toque o palco ganha a classe "go": .rv aparece, .hd some, .sw liga. */
  var L = {
    inicio: { name: 'Início', steps: [
      { t: 'Veja a operação de relance', d: 'Vendas, pedidos e perguntas do período ficam juntos na primeira tela.',
        ui: H('Início', 'Resumo da sua operação') + '<div class="m-g3">' + K('Vendas hoje', 'R$ 1.280', '+18%') + K('Pedidos', '14', 'hoje') + K('Perguntas', '3', 'sem resposta') + '</div>' + BARS([30, 46, 38, 62, 52, 78, 90]) },
      { t: 'Troque o período', d: 'Escolha hoje, ontem, 7 ou 30 dias e o gráfico se ajusta na hora.', tap: '#s7',
        ui: H('Vendas', 'Volume por período') + '<div class="m-seg"><span>Hoje</span><span>Ontem</span><span id="s7" class="sel">7 dias</span><span>30 dias</span></div>' + '<div class="hd">' + BARS([30, 40, 34, 48, 44, 52, 58]) + '</div><div class="rv">' + BARS([48, 70, 56, 88, 64, 94, 100]) + '</div>' },
      { t: 'Aja pelo que está pendente', d: 'Pedidos para encaminhar e perguntas sem resposta aparecem com atalho direto.', tap: '#pq',
        ui: H('Para acompanhar') + '<div class="m-l"><div class="m-li"><span>Pedidos para encaminhar</span><b>2</b></div><div class="m-li" id="pq"><span>Perguntas sem resposta</span><b>3</b></div><div class="m-li"><span>Produtos publicados</span><b>8</b></div></div>' + TOAST('Abrindo Atendimento') }
    ] },

    fornecedores: { name: 'Produtos em alta', steps: [
      { t: 'Pesquise um nicho', d: 'Digite o que você quer vender, como "garrafa térmica".',
        ui: H('Produtos em alta', 'Ache o produto certo') + IN('q', 'Buscar produtos', 'garrafa térmica') + '<div class="m-g3 rv-late">' + PROD('', '#e8e8e6', 'Garrafa térmica', 'R$ 39') + PROD('', '#dcdcda', 'Fone Bluetooth', 'R$ 52') + PROD('', '#e4e4e2', 'Câmera de ação', 'R$ 47') + '</div>' },
      { t: 'Filtre os resultados', d: 'Refine por preço e ordem para ver só o que combina com a sua loja.', tap: '#f1',
        ui: H('Resultados') + '<div class="m-chips"><span id="f1" class="m-chip">Preço: até R$ 60</span><span class="m-chip">Mais vendidos</span></div><div class="m-g3">' + PROD('', '#e8e8e6', 'Garrafa térmica', 'R$ 39') + PROD('', '#dcdcda', 'Fone Bluetooth', 'R$ 52') + '<div class="m-p hd">' + IMG('#e4e4e2') + '<b>Câmera premium</b><span>R$ 98</span></div></div>' },
      { t: 'Escolha o produto', d: 'Toque no que gostou para ver o fornecedor e o preço de custo.', tap: '#p2',
        ui: H('Resultados') + '<div class="m-g3">' + PROD('', '#e8e8e6', 'Garrafa térmica', 'R$ 39') + PROD('p2', '#dcdcda', 'Fone Bluetooth', 'R$ 52') + PROD('', '#e4e4e2', 'Câmera de ação', 'R$ 47') + '</div>' },
      { t: 'Monte o anúncio com um clique', d: 'A Stark prepara o anúncio e leva para Meus produtos.', tap: '#mk',
        ui: H('Fone Bluetooth', 'Fornecedor com estoque') + '<div class="m-card"><div class="m-row">' + IMG('#dcdcda') + '<div><b>R$ 52,00</b><small>custo no fornecedor</small></div></div></div>' + BTN('mk', 'Montar anúncio') + TOAST('Anúncio pronto em Meus produtos') }
    ] },

    produtos: { name: 'Meus produtos', steps: [
      { t: 'Seus anúncios num só lugar', d: 'Cada produto mostra o status: rascunho, pronto ou publicado.',
        ui: H('Meus produtos', 'Anúncios para o Mercado Livre') + '<div class="m-l">' + '<div class="m-li">' + IMG('#e8e8e6') + '<span>Garrafa térmica</span><em class="tg ok">Publicado</em></div><div class="m-li">' + IMG('#dcdcda') + '<span>Fone Bluetooth</span><em class="tg">Pronto</em></div><div class="m-li">' + IMG('#e4e4e2') + '<span>Câmera de ação</span><em class="tg">Rascunho</em></div></div>' },
      { t: 'Ajuste o seu preço', d: 'O preço de venda é seu. Mude quando quiser e veja a margem.', tap: '#pr',
        ui: H('Fone Bluetooth') + '<div class="m-card"><small>Preço de venda</small><div class="m-in big" id="pr"><span class="hd">R$ 89,90</span><span class="rv">R$ 94,90</span></div><div class="m-g2"><div class="m-k"><small>Custo</small><b>R$ 52</b></div><div class="m-k"><small>Margem</small><b><span class="hd">R$ 37,90</span><span class="rv">R$ 42,90</span></b></div></div></div>' },
      { t: 'Publique no Mercado Livre', d: 'Com um toque o anúncio vai ao ar na sua conta conectada.', tap: '#pb',
        ui: H('Fone Bluetooth') + '<div class="m-card"><div class="m-row">' + IMG('#dcdcda') + '<div><b>R$ 94,90</b><small><span class="hd">Pronto para publicar</span><span class="rv">Publicado no Mercado Livre</span></small></div></div></div>' + BTN('pb', 'Publicar') + TOAST('Anúncio publicado') }
    ] },

    monitor: { name: 'Preços e estoque', steps: [
      { t: 'A Stark confere o fornecedor', d: 'A cada 5 minutos o preço e o estoque do fornecedor são consultados.',
        ui: H('Preços e estoque', 'Menos risco de vender o que acabou') + '<div class="m-l"><div class="m-li"><span>Garrafa térmica</span><em class="tg ok">Em estoque · 42</em></div><div class="m-li"><span>Fone Bluetooth</span><em class="tg ok">Em estoque · 18</em></div></div><div class="m-pulse"><i></i>Última conferência há 2 min</div>' },
      { t: 'Ative o estoque automático', d: 'A quantidade disponível é enviada ao seu anúncio sozinha.', tap: '#sw1',
        ui: H('Estoque automático') + '<div class="m-card m-row sp"><div><b>Enviar estoque ao anúncio</b><small>Atualiza o Mercado Livre quando o fornecedor muda</small></div>' + SW('sw1') + '</div>' + TOAST('Estoque automático ativado') },
      { t: 'O preço continua com você', d: 'A Stark avisa se o custo mudar, mas o seu preço de venda só muda se você mudar.',
        ui: H('Aviso de custo') + '<div class="m-card"><div class="m-row sp"><span>Custo no fornecedor</span><b>R$ 52 → R$ 55</b></div><div class="m-row sp"><span>Seu preço de venda</span><b>R$ 94,90 <em class="tg ok">Seu controle</em></b></div></div>' }
    ] },

    pedidos: { name: 'Rastreamento', steps: [
      { t: 'Suas vendas com rastreio', d: 'As vendas do Mercado Livre aparecem com envio e código de rastreio.',
        ui: H('Rastreamento', 'Vendas do Mercado Livre') + '<div class="m-l"><div class="m-li">' + IMG('#e8e8e6') + '<span>Garrafa térmica<small>BR123456789</small></span><em class="tg">A caminho</em></div><div class="m-li">' + IMG('#dcdcda') + '<span>Fone Bluetooth<small>Aguardando envio</small></span><em class="tg">Encaminhar</em></div></div>' },
      { t: 'Abra uma venda', d: 'Veja comprador, status e o que falta fazer.', tap: '#v2',
        ui: H('Vendas') + '<div class="m-l"><div class="m-li">' + IMG('#e8e8e6') + '<span>Garrafa térmica<small>BR123456789</small></span><em class="tg">A caminho</em></div><div class="m-li" id="v2">' + IMG('#dcdcda') + '<span>Fone Bluetooth<small>Aguardando envio</small></span><em class="tg">Encaminhar</em></div></div>' },
      { t: 'Fornecedor perto do comprador', d: 'Em cada venda a Stark sugere fornecedores próximos para a entrega chegar mais rápido.',
        ui: H('Fone Bluetooth', 'Entrega para Curitiba · PR') + '<div class="m-l"><div class="m-li best"><span>Fornecedor Sul<small>Curitiba · PR</small></span><em class="tg ok">Mais rápido</em></div><div class="m-li"><span>Fornecedor Sudeste<small>São Paulo · SP</small></span><em class="tg">+2 dias</em></div></div>' }
    ] },

    atendimento: { name: 'Atendimento', steps: [
      { t: 'A pergunta chega', d: 'As perguntas dos compradores nos seus anúncios aparecem aqui.',
        ui: H('Atendimento', 'Perguntas dos compradores') + '<div class="m-card"><small>Fone Bluetooth</small><b>Tem em outras cores?</b></div>' },
      { t: 'A resposta já vem pronta', d: 'A Stark escreve uma sugestão. Você lê e ajusta se quiser.',
        ui: H('Atendimento') + '<div class="m-card"><small>Tem em outras cores?</small></div><div class="m-card sug"><small>Resposta sugerida</small><span class="m-ty big" style="--n:60">Olá! Temos nas cores preto e branco. Posso ajudar em algo mais?</span></div>' },
      { t: 'Revise e envie', d: 'Um toque e a resposta vai para o comprador. A resposta automática vale nos planos que a incluem.', tap: '#en',
        ui: H('Atendimento') + '<div class="m-card sug"><small>Resposta sugerida</small><b>Olá! Temos nas cores preto e branco. Posso ajudar em algo mais?</b></div>' + BTN('en', 'Enviar resposta') + TOAST('Resposta enviada') }
    ] },

    avaliacoes: { name: 'Avaliações', steps: [
      { t: 'O que os compradores dizem', d: 'Os comentários dos seus produtos publicados ficam reunidos num só lugar.',
        ui: H('Avaliações', 'Produtos publicados no Mercado Livre') + '<div class="m-l"><div class="m-li"><span>' + star(5) + '<small>"Chegou rápido e bem embalado."</small></span></div><div class="m-li"><span>' + star(4) + '<small>"Bom produto, cor igual à foto."</small></span></div></div>' },
      { t: 'Use para melhorar o anúncio', d: 'Repare no que se repete nos comentários e ajuste fotos e descrição.',
        ui: H('Avaliações') + '<div class="m-g3">' + K('Nota média', '4,8', '★') + K('Avaliações', '36', 'no total') + K('5 estrelas', '81%', '') + '</div>' + BARS([20, 28, 40, 70, 100]) }
    ] },

    meus: { name: 'Meus fornecedores', steps: [
      { t: 'Guarde quem vende para você', d: 'Salve os fornecedores que você usa para achar rápido depois.',
        ui: H('Meus fornecedores', 'Fornecedores organizados') + '<div class="m-l"><div class="m-li"><span>Fornecedor Sul<small>Casa e cozinha</small></span><em class="tg ok">Salvo</em></div><div class="m-li"><span>Fornecedor Sudeste<small>Beleza</small></span><em class="tg ok">Salvo</em></div></div>' },
      { t: 'Encontre novos por categoria', d: 'Filtre por categoria e veja só os fornecedores ligados ao Mercado Livre.', tap: '#ct',
        ui: H('Buscar fornecedores') + '<div class="m-chips"><span class="m-chip">Todos</span><span class="m-chip" id="ct">Casa e cozinha</span><span class="m-chip">Beleza</span></div><div class="m-l"><div class="m-li"><span>Fornecedor Norte<small class="hd">Eletrônicos</small><small class="rv">Casa e cozinha</small></span><em class="tg">Salvar</em></div></div>' },
      { t: 'Salve com um toque', d: 'O fornecedor entra na sua lista e fica à mão ao montar anúncios.', tap: '#sv',
        ui: H('Fornecedor Norte', 'Casa e cozinha') + BTN('sv', 'Salvar fornecedor') + TOAST('Fornecedor salvo') }
    ] },

    integracoes: { name: 'Integrações', steps: [
      { t: 'O passo que libera tudo', d: 'É por esta conexão que a Stark publica anúncios, lê pedidos e responde perguntas.',
        ui: H('Integrações', 'Conecte suas contas') + '<div class="m-card m-row sp"><div class="m-row"><img class="m-logo" src="/mercado-livre-icon.png" alt=""><div><b>Mercado Livre</b><small>Anúncios, pedidos e perguntas</small></div></div><em class="tg">Desconectado</em></div>' },
      { t: 'Toque em Conectar', d: 'Você será levado ao Mercado Livre para autorizar com a sua conta.', tap: '#cn',
        ui: H('Mercado Livre') + '<div class="m-card"><b>Conectar sua conta</b><small>Você autoriza no Mercado Livre e volta para a Stark.</small></div>' + BTN('cn', 'Conectar Mercado Livre') + TOAST('Redirecionando ao Mercado Livre') },
      { t: 'Pronto, conectado', d: 'Se quiser, você desconecta quando quiser.',
        ui: H('Integrações') + '<div class="m-card m-row sp"><div class="m-row"><img class="m-logo" src="/mercado-livre-icon.png" alt=""><div><b>Mercado Livre</b><small>Conta conectada</small></div></div><em class="tg ok">' + ck + ' Conectado</em></div>' }
    ] },

    indique: { name: 'Indique e ganhe', steps: [
      { t: 'Copie o seu link', d: 'Cada pessoa que se cadastrar por ele fica ligada à sua conta.', tap: '#cp',
        ui: H('Indique e ganhe', 'Renda extra todo mês') + '<div class="m-card m-row sp"><b>stark.link/seu-codigo</b>' + BTN('cp', 'Copiar', 1) + '</div>' + TOAST('Link copiado') },
      { t: 'Compartilhe', d: 'Mande para amigos, grupos e redes. Quem entrar por ele paga a mensalidade normal.',
        ui: H('Compartilhar') + '<div class="m-chips"><span class="m-chip">WhatsApp</span><span class="m-chip">Instagram</span><span class="m-chip">E-mail</span></div><div class="m-card"><small>Indicados</small><b>3 pessoas</b></div>' },
      { t: 'Receba 50% todo mês', d: 'Você ganha metade de cada mensalidade paga, enquanto a pessoa continuar assinando.',
        ui: H('Comissões') + '<div class="m-g3">' + K('Indicados ativos', '3', '') + K('Por mês', 'R$ 74', '') + K('Sacável', 'R$ 148', '') + '</div>' + BARS([20, 34, 48, 62, 74]) }
    ] },

    planos: { name: 'Planos', steps: [
      { t: 'Escolha o plano', d: 'Os recursos são os mesmos. Muda o tamanho do catálogo e o nível de automação.', tap: '#pl2',
        ui: H('Planos', 'Comece pelo que cabe em você') + '<div class="m-g3"><div class="m-p"><b>Essencial</b><span>Catálogo menor</span></div><div class="m-p" id="pl2"><b>Pro</b><span>Mais automação</span></div><div class="m-p"><b>Escala</b><span>Catálogo grande</span></div></div>' },
      { t: 'Pague como preferir', d: 'Pix ou cartão. Você cancela quando quiser.',
        ui: H('Pagamento') + '<div class="m-chips"><span class="m-chip sel">Pix</span><span class="m-chip">Cartão</span></div><div class="m-card"><small>Cancele quando quiser</small></div>' + TOAST('Assinatura ativa') }
    ] },

    conta: { name: 'Minha conta', steps: [
      { t: 'Seus dados em um lugar', d: 'Nome, e-mail e assinatura ficam juntos na sua conta.',
        ui: H('Minha conta', 'Seu acesso seguro') + '<div class="m-l"><div class="m-li"><span>E-mail<small>voce@exemplo.com</small></span><em class="tg ok">Verificado</em></div><div class="m-li"><span>Assinatura<small>Ativa</small></span><em class="tg ok">Ativa</em></div></div>' },
      { t: 'Mantenha o acesso seguro', d: 'Troque a senha quando quiser e veja onde sua conta está conectada.', tap: '#ps',
        ui: H('Segurança') + '<div class="m-card m-row sp"><div><b>Senha</b><small>Troque quando quiser</small></div>' + BTN('ps', 'Alterar', 1) + '</div>' + TOAST('Senha atualizada') }
    ] }
  };
  L['integracoes-ml'] = L.integracoes;

  var ORDER = ['inicio', 'fornecedores', 'produtos', 'monitor', 'pedidos', 'atendimento', 'avaliacoes', 'meus', 'integracoes', 'indique', 'planos', 'conta'];
  var DUR = 6200;

  /* ---------- estilo ---------- */
  var css = '' +
    '.lz-btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px 0 10px;border-radius:999px;border:1px solid var(--line2,#d4d4d2);background:var(--s1,#fff);color:var(--text,#0a0a0a);font:600 13px/1 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap;flex:none;transition:transform .12s,border-color .2s}' +
    '.lz-btn:hover{border-color:var(--text,#0a0a0a)}.lz-btn:active{transform:scale(.97)}' +
    '.lz-btn i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--text,#0a0a0a);color:var(--s1,#fff)}' +
    '.lz-btn svg{width:9px;height:9px;margin-left:1px}' +
    '.lz-row{display:flex;justify-content:flex-end;margin:0 0 12px}' +
    '@media(max-width:700px){.main .mp-top .lz-btn,.main .ph .lz-btn{order:3}}' +
    '.lz-ov{position:fixed;inset:0;z-index:9980;display:grid;place-items:center;padding:16px;background:rgba(8,8,8,.62);animation:lzf .22s ease}' +
    '@keyframes lzf{from{opacity:0}to{opacity:1}}' +
    '.lz-box{width:min(720px,100%);max-height:calc(100dvh - 32px);overflow:auto;border-radius:20px;background:var(--s1,#fff);color:var(--text,#0a0a0a);border:1px solid var(--line,#e5e5e3);box-shadow:0 30px 80px rgba(0,0,0,.35);font-family:Inter,system-ui,sans-serif;animation:lzu .32s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes lzu{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}' +
    '.lz-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px 0 20px}' +
    '.lz-hd b{font:600 13px/1 Inter,system-ui,sans-serif;color:var(--t2,#525252);letter-spacing:.02em}' +
    '.lz-x{width:36px;height:36px;border:0;border-radius:10px;background:none;color:var(--t2,#525252);cursor:pointer;display:grid;place-items:center}.lz-x:hover{background:var(--soft,#f3f3f3);color:var(--text,#0a0a0a)}' +
    '.lz-segs{display:flex;gap:5px;padding:12px 20px 0}' +
    '.lz-sg{flex:1;height:4px;border-radius:2px;background:var(--line,#e5e5e3);overflow:hidden;border:0;padding:0;cursor:pointer}.lz-sg i{display:block;height:100%;width:0;background:var(--text,#0a0a0a)}.lz-sg.done i{width:100%}' +
    '.lz-st{position:relative;margin:14px 20px 0;aspect-ratio:16/9.6;border-radius:14px;background:var(--soft,#f3f3f3);border:1px solid var(--line,#e5e5e3);overflow:hidden;font-size:13px;line-height:1.35}' +
    '.lz-win{position:absolute;inset:12px;padding:16px 18px;border-radius:12px;background:var(--s1,#fff);border:1px solid var(--line,#e5e5e3);box-shadow:0 6px 24px rgba(0,0,0,.06);overflow:hidden;display:flex;flex-direction:column;gap:12px;animation:lzs .5s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes lzs{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.lz-win>*{animation:lzs .5s cubic-bezier(.2,.8,.2,1) backwards}.lz-win>*:nth-child(2){animation-delay:.08s}.lz-win>*:nth-child(3){animation-delay:.16s}.lz-win>*:nth-child(4){animation-delay:.24s}' +
    '.lz-tag{position:absolute;right:20px;bottom:8px;font-size:10.5px;color:var(--t3,#737373);z-index:2}' +
    '.m-h b{display:block;font:600 16px/1.2 "Inter Tight",Inter,system-ui,sans-serif;letter-spacing:-.01em}.m-h span{display:block;margin-top:3px;font-size:12px;color:var(--t2,#525252)}' +
    '.m-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.m-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}' +
    '.m-k{padding:10px 12px;border:1px solid var(--line,#e5e5e3);border-radius:10px;min-width:0}.m-k small{display:block;font-size:11px;color:var(--t2,#525252)}.m-k b{display:block;margin-top:3px;font:600 17px/1.1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;position:relative}.m-k em{display:block;margin-top:2px;font-style:normal;font-size:11px;color:#15803d}' +
    '.m-img{display:block;flex:none;width:34px;height:34px;border-radius:8px;background-size:cover;background-position:center;background-color:var(--soft,#f3f3f3)}.m-card .m-img{width:84px;height:84px;border-radius:12px}.m-p .m-img{width:100%;height:auto;aspect-ratio:16/10;margin-bottom:6px}' +
    '.m-p{padding:8px;border:1px solid var(--line,#e5e5e3);border-radius:10px;min-width:0;transition:border-color .2s,box-shadow .2s}.m-p b{display:block;font-size:12px;line-height:1.25}.m-p span{display:block;font-size:11.5px;color:var(--t2,#525252);margin-top:2px}' +
    '.m-p.pick,.m-p.hit{border-color:var(--text,#0a0a0a);box-shadow:0 0 0 2px rgba(10,10,10,.12)}' +
    '.m-l{display:flex;flex-direction:column;gap:6px}.m-li{display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid var(--line,#e5e5e3);border-radius:10px;transition:border-color .2s,background .2s}' +
    '.m-li>span{flex:1;min-width:0;font-weight:500}.m-li small{display:block;font-weight:400;font-size:11px;color:var(--t2,#525252)}.m-li b{font-variant-numeric:tabular-nums}.m-li.best{border-color:#16a34a;background:rgba(22,163,74,.06)}.m-li.hit{border-color:var(--text,#0a0a0a);background:var(--soft,#f3f3f3)}' +
    '.m-card{padding:11px 13px;border:1px solid var(--line,#e5e5e3);border-radius:12px}.m-card small{display:block;font-size:11.5px;color:var(--t2,#525252)}.m-card b{display:block;font-size:13.5px}.m-card.sug{background:var(--soft,#f3f3f3)}.m-card .m-ty.big{display:inline-block;font-weight:600;font-size:13px}' +
    '.m-row{display:flex;align-items:center;gap:12px}.m-row.sp{justify-content:space-between}.m-row>div{min-width:0}' +
    '.m-btn{display:inline-flex;align-items:center;justify-content:center;align-self:flex-start;height:36px;padding:0 16px;border-radius:10px;background:#0a0a0a;color:#fff;font:600 13px/1 Inter,system-ui,sans-serif;white-space:nowrap;transition:transform .12s}.m-btn.g{background:transparent;color:var(--text,#0a0a0a);border:1px solid var(--line2,#d4d4d2)}.m-btn.hit{transform:scale(.95)}' +
    'html[data-th=dark] .m-btn:not(.g){background:#fdfdfc;color:#0a0a0a}' +
    '.m-in{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;border:1px solid var(--line2,#d4d4d2);border-radius:10px;color:var(--t2,#525252)}.m-in.big{height:44px;font:600 17px Inter,system-ui,sans-serif;color:var(--text,#0a0a0a);font-variant-numeric:tabular-nums}.m-ph{color:var(--t3,#737373)}' +
    '.m-ty{display:inline-block;max-width:100%;overflow:hidden;white-space:nowrap;width:0;color:var(--text,#0a0a0a);animation:lzty 1.4s steps(var(--n)) .5s forwards}.m-card .m-ty.big{white-space:normal;width:auto;max-width:none;animation:lzfade .9s ease .5s backwards}' +
    '@keyframes lzty{to{width:calc(var(--n) * 1ch + 4px)}}@keyframes lzfade{from{opacity:0;transform:translateY(4px)}}' +
    '.m-seg{display:inline-flex;gap:4px;padding:3px;border-radius:10px;background:var(--soft,#f3f3f3);align-self:flex-start}.m-seg span{padding:7px 11px;border-radius:8px;font-size:12px;font-weight:500;color:var(--t2,#525252)}.m-seg span.sel{background:var(--s1,#fff);color:var(--text,#0a0a0a);box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
    '.go .m-seg span.sel{background:#0a0a0a;color:#fff}html[data-th=dark] .go .m-seg span.sel{background:#fdfdfc;color:#0a0a0a}' +
    '.m-chips{display:flex;gap:6px;flex-wrap:wrap}.m-chip{padding:7px 12px;border-radius:999px;border:1px solid var(--line2,#d4d4d2);font-size:12px;font-weight:500;transition:background .2s,color .2s,border-color .2s}.m-chip.sel,.m-chip.hit{background:#0a0a0a;color:#fff;border-color:#0a0a0a}html[data-th=dark] .m-chip.sel,html[data-th=dark] .m-chip.hit{background:#fdfdfc;color:#0a0a0a;border-color:#fdfdfc}' +
    '.tg{font-style:normal;flex:none;display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;border:1px solid var(--line2,#d4d4d2);font-size:11px;font-weight:600;color:var(--t2,#525252)}.tg.ok{border-color:rgba(22,163,74,.4);color:#15803d;background:rgba(22,163,74,.08)}html[data-th=dark] .tg.ok{color:#4ade80}' +
    '.m-st{display:inline-flex;gap:1px}.m-st i{font-style:normal;color:var(--line2,#d4d4d2);font-size:13px}.m-st i.on{color:#f59e0b}' +
    '.m-bars{display:flex;align-items:flex-end;gap:8px;height:84px;padding-top:4px;border-bottom:1px solid var(--line,#e5e5e3);flex:none}.m-bars u{flex:1;border-radius:5px 5px 0 0;background:var(--text,#0a0a0a);opacity:.9;height:var(--h);transform-origin:bottom;animation:lzbar .7s cubic-bezier(.2,.8,.2,1) var(--d) backwards}' +
    '@keyframes lzbar{from{transform:scaleY(0)}}' +
    '.m-sw{position:relative;flex:none;width:44px;height:26px;border-radius:999px;background:var(--line2,#d4d4d2);transition:background .25s}.m-sw i{position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .25s cubic-bezier(.2,.8,.2,1)}' +
    '.go .m-sw{background:#16a34a}.go .m-sw i{transform:translateX(18px)}' +
    '.m-pulse{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--t2,#525252)}.m-pulse i{width:8px;height:8px;border-radius:50%;background:#16a34a;animation:lzp 1.6s ease-in-out infinite}@keyframes lzp{0%,100%{box-shadow:0 0 0 0 rgba(22,163,74,.5)}50%{box-shadow:0 0 0 6px rgba(22,163,74,0)}}' +
    '.m-logo{flex:none;width:36px;height:36px;border-radius:9px;object-fit:contain}' +
    '.m-toast{position:absolute;left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100% - 24px);bottom:16px;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:#0a0a0a;color:#fff;font-size:12.5px;font-weight:600;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.25)}.m-toast svg{color:#4ade80}' +
    'html[data-th=dark] .m-toast{background:#fdfdfc;color:#0a0a0a}html[data-th=dark] .m-toast svg{color:#16a34a}' +
    '.lz-st .rv{opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s}.lz-st.go .rv{opacity:1;transform:none}.lz-st.go .hd{display:none}.lz-st:not(.go) .rv{display:none}.lz-st.go .m-toast.rv{display:flex}.lz-st:not(.go) .m-toast.rv{display:flex;opacity:0}' +
    '.lz-ring{position:absolute;z-index:3;pointer-events:none;border-radius:12px;border:2px solid #2563eb;box-shadow:0 0 0 4px rgba(37,99,235,.18);opacity:0;transition:opacity .25s}.lz-ring::after{content:attr(data-l);position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);padding:4px 9px;border-radius:999px;background:#2563eb;color:#fff;font:600 11px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}.lz-ring.on{opacity:1;animation:lzr 1.4s ease-out infinite}@keyframes lzr{0%{box-shadow:0 0 0 0 rgba(37,99,235,.45)}100%{box-shadow:0 0 0 10px rgba(37,99,235,0)}}' +
    '.lz-cur{position:absolute;z-index:4;left:0;top:0;width:26px;height:26px;pointer-events:none;opacity:0;transition:transform .9s cubic-bezier(.45,.05,.2,1),opacity .25s;filter:drop-shadow(0 3px 6px rgba(0,0,0,.4))}.lz-cur.on{opacity:1}' +
    '.lz-cur::after{content:"";position:absolute;left:-8px;top:-8px;width:24px;height:24px;border-radius:50%;background:rgba(37,99,235,.45);transform:scale(0);opacity:0}.lz-cur.tap::after{animation:lzt .5s ease-out}@keyframes lzt{0%{transform:scale(.2);opacity:.95}100%{transform:scale(2.4);opacity:0}}' +
    '.lz-cap{padding:16px 20px 4px;min-height:92px}.lz-cap small{display:block;font-size:12px;font-weight:600;color:var(--t3,#737373);letter-spacing:.02em}.lz-cap h3{margin:4px 0 4px;font:600 19px/1.25 "Inter Tight",Inter,system-ui,sans-serif;letter-spacing:-.01em}.lz-cap p{margin:0;font-size:14.5px;line-height:1.5;color:var(--t2,#525252)}.lz-cap>*{animation:lzfade .35s ease backwards}' +
    '.lz-ct{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 20px 18px}.lz-ct>div{display:flex;gap:8px}' +
    '.lz-b{height:40px;min-width:40px;padding:0 14px;border-radius:10px;border:1px solid var(--line2,#d4d4d2);background:transparent;color:var(--text,#0a0a0a);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}.lz-b:active{transform:scale(.97)}.lz-b[disabled]{opacity:.4;cursor:default}.lz-b.p{background:#0a0a0a;border-color:#0a0a0a;color:#fff}html[data-th=dark] .lz-b.p{background:#fdfdfc;border-color:#fdfdfc;color:#0a0a0a}.lz-b[hidden]{display:none}' +
    '.lz-box.pz *{animation-play-state:paused!important}' +
    '@media(max-width:700px){.lz-ov{align-items:end;padding:0}.lz-box{border-radius:20px 20px 0 0;max-height:94dvh;width:100%;padding-bottom:env(safe-area-inset-bottom)}.lz-st{aspect-ratio:4/3.9;margin:12px 14px 0;font-size:12.5px}.lz-segs,.lz-hd,.lz-cap,.lz-ct{padding-left:16px;padding-right:16px}.lz-win{inset:8px;padding:12px;gap:10px}.m-g3{gap:6px}.m-k b{font-size:15px}.m-bars{height:64px}.lz-cap{min-height:96px}.lz-cap h3{font-size:18px}}' +
    '@media(prefers-reduced-motion:reduce){.lz-ov,.lz-box,.lz-win,.lz-win>*,.m-bars u,.m-ty,.lz-cap>*{animation:none!important}.m-ty{width:auto}.lz-cur{display:none}}';

  function addCss() {
    if (document.getElementById('lz-css')) return;
    var st = document.createElement('style'); st.id = 'lz-css'; st.textContent = css; document.head.appendChild(st);
  }

  /* ---------- player ---------- */
  var cur = null, root = null, lastFocus = null;

  function key() {
    var h = (location.hash || '#inicio').slice(1);
    if (h.indexOf('integracoes') === 0) return 'integracoes';
    if (h.indexOf('meus') === 0) return 'meus';
    return h;
  }
  function has(k) { return !!L[k]; }

  function open(k, at) {
    if (!L[k] || root) return;
    addCss();
    var lesson = L[k], steps = lesson.steps, n = steps.length, i = 0, t = 0, playing = true, raf = 0, last = 0, phase = 0;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    lastFocus = document.activeElement;
    root = document.createElement('div'); root.className = 'lz-ov';
    root.innerHTML = '<div class="lz-box" role="dialog" aria-modal="true" aria-label="Tutorial: ' + lesson.name + '">' +
      '<div class="lz-hd"><b>TUTORIAL · ' + lesson.name.toUpperCase() + '</b><button type="button" class="lz-x" aria-label="Fechar tutorial"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="lz-segs">' + steps.map(function (s, j) { return '<button type="button" class="lz-sg" aria-label="Passo ' + (j + 1) + '"><i></i></button>'; }).join('') + '</div>' +
      '<div class="lz-st"><div class="lz-win"></div><div class="lz-ring"></div><div class="lz-cur"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 3l14 8-6 2 4 7-3 1-4-7-5 4z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg></div><span class="lz-tag">Exemplo ilustrativo</span></div>' +
      '<div class="lz-cap"><small></small><h3></h3><p></p></div>' +
      '<div class="lz-ct"><button type="button" class="lz-b lz-pl" aria-label="Pausar"></button><div><button type="button" class="lz-b lz-pv">Voltar</button><button type="button" class="lz-b p lz-nx">Próximo</button></div></div></div>';
    document.body.appendChild(root);
    var box = root.querySelector('.lz-box'), stage = root.querySelector('.lz-st'), win = root.querySelector('.lz-win'),
        ring = root.querySelector('.lz-ring'), pc = root.querySelector('.lz-cur'), segs = root.querySelectorAll('.lz-sg'),
        pl = root.querySelector('.lz-pl'), pv = root.querySelector('.lz-pv'), nx = root.querySelector('.lz-nx');
    var PLAY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>Continuar',
        PAUSE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>Pausar',
        AGAIN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 109-9 9 9 0 00-6.7 3M3 4v5h5"/></svg>Rever';

    function target() { var s = steps[i]; return s.tap ? win.querySelector(s.tap) : null; }
    function relRect(el) { var a = stage.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }; }

    function go(j) {
      i = Math.max(0, Math.min(n - 1, j)); t = 0; phase = 0;
      var s = steps[i];
      stage.classList.remove('go'); ring.classList.remove('on'); pc.classList.remove('on', 'tap');
      win.style.animation = 'none'; void win.offsetWidth; win.style.animation = '';
      win.innerHTML = s.ui;
      var cap = root.querySelector('.lz-cap'), c2 = cap.cloneNode(true); cap.parentNode.replaceChild(c2, cap);
      c2.querySelector('small').textContent = 'Passo ' + (i + 1) + ' de ' + n;
      c2.querySelector('h3').textContent = s.t; c2.querySelector('p').textContent = s.d;
      segs.forEach(function (g, j) { g.classList.toggle('done', j < i); g.firstChild.style.width = j < i ? '100%' : '0'; });
      pv.disabled = i === 0;
      nx.textContent = i === n - 1 ? 'Concluir' : 'Próximo';
      if (reduce) { stage.classList.add('go'); }
      syncPlay();
    }
    function syncPlay() {
      var fin = i === n - 1 && !playing && t >= DUR;
      pl.innerHTML = fin ? AGAIN : playing ? PAUSE : PLAY;
      pl.setAttribute('aria-label', fin ? 'Rever tutorial' : playing ? 'Pausar' : 'Continuar');
      box.classList.toggle('pz', !playing);
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      var dt = Math.min(64, now - (last || now)); last = now;
      if (!playing) return;
      t += dt;
      var s = steps[i], tg = target();
      segs[i].firstChild.style.width = Math.min(100, t / DUR * 100) + '%';
      if (!reduce && tg) {
        if (phase === 0 && t > 700) {
          phase = 1;
          var r = relRect(tg), sr = stage.getBoundingClientRect();
          pc.style.transition = 'none'; pc.style.transform = 'translate(' + (sr.width * 0.78) + 'px,' + (sr.height * 0.82) + 'px)'; void pc.offsetWidth;
          pc.classList.add('on'); pc.style.transition = '';
          pc.style.transform = 'translate(' + (r.x + r.w * 0.55) + 'px,' + (r.y + r.h * 0.55) + 'px)';
          ring.style.left = (r.x - 4) + 'px'; ring.style.top = (r.y - 4) + 'px'; ring.style.width = (r.w + 8) + 'px'; ring.style.height = (r.h + 8) + 'px'; ring.setAttribute('data-l', /^(Digite|Pesq)/.test(s.t) ? '' : 'Toque aqui'); ring.classList.add('on');
        } else if (phase === 1 && t > 1700) {
          phase = 2; pc.classList.add('tap'); tg.classList.add('hit'); stage.classList.add('go');
        } else if (phase === 2 && t > 2300) {
          phase = 3; pc.classList.remove('on', 'tap'); ring.classList.remove('on');
        }
      } else if (!reduce && !tg && phase === 0 && t > 900) { phase = 3; stage.classList.add('go'); }
      if (t >= DUR) {
        if (i < n - 1) go(i + 1);
        else { playing = false; t = DUR; syncPlay(); }
      }
    }

    function close() {
      cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey);
      root.style.transition = 'opacity .18s'; root.style.opacity = '0';
      var r = root; root = null; setTimeout(function () { r.remove(); }, 180);
      try { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') { if (i < n - 1) go(i + 1); }
      else if (e.key === 'ArrowLeft') { if (i > 0) go(i - 1); }
      else if (e.key === ' ' && document.activeElement && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); pl.click(); }
    }
    root.querySelector('.lz-x').onclick = close;
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    segs.forEach(function (g, j) { g.onclick = function () { playing = true; go(j); }; });
    pv.onclick = function () { playing = true; go(i - 1); };
    nx.onclick = function () { if (i >= n - 1) close(); else { playing = true; go(i + 1); } };
    pl.onclick = function () {
      if (i === n - 1 && t >= DUR && !playing) { playing = true; go(0); return; }
      playing = !playing; syncPlay();
    };
    document.addEventListener('keydown', onKey);
    go(at || 0);
    raf = requestAnimationFrame(tick);
    root.querySelector('.lz-x').focus({ preventScroll: true });
  }

  /* ---------- botão "Tutorial" no topo de cada área ---------- */
  var PLAYSVG = '<i><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg></i>';
  function inject() {
    var m = document.getElementById('m'); if (!m) return;
    addCss();
    var k = key();
    var ex = m.querySelector('.lz-btn');
    if (!L[k]) { if (ex) { var r0 = ex.closest('.lz-row'); (r0 || ex).remove(); } return; }
    if (ex && ex.dataset.k === k) return;
    if (ex) (ex.closest('.lz-row') || ex).remove();
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lz-btn'; b.dataset.k = k; b.innerHTML = PLAYSVG + 'Tutorial';
    b.setAttribute('aria-label', 'Abrir tutorial em vídeo de ' + L[k].name);
    b.onclick = function () { open(k); };
    var ctl = m.querySelector('.sd-ctl'), top = m.querySelector('.mp-top') || m.querySelector('.ph');
    if (ctl) ctl.insertBefore(b, ctl.firstChild);
    else if (top) top.appendChild(b);
    else { var row = document.createElement('div'); row.className = 'lz-row'; row.appendChild(b); m.insertBefore(row, m.firstChild); }
  }
  var pend = 0;
  function sched() { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; inject(); }); }
  function boot() {
    var m = document.getElementById('m'); if (!m) return;
    new MutationObserver(sched).observe(m, { childList: true });
    window.addEventListener('hashchange', sched);
    sched();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.starkLessons = { open: open, has: has, order: ORDER };
})();
