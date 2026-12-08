/* Tutoriais em vídeo por área do painel, feitos com telas reais da plataforma.
   Cada passo mostra um print real, um cursor que vai até o botão e o resultado do toque.
   Imagens e posições: /painel/tut/ (manifest.json + <área>-<passo>-<d|m>[a].webp).
   API: window.starkLessons.open('inicio'), .has('inicio'). */
(function () {
  'use strict';

  var L = {
    inicio: { name: 'Início', steps: [
      { t: 'Veja a operação de relance', d: 'Vendas, pedidos pagos, ticket médio e lucro estimado ficam juntos na primeira tela.' },
      { t: 'Troque o período', d: 'Escolha hoje, ontem, 7 ou 30 dias e o gráfico se ajusta na hora.' },
      { t: 'Aja pelo que está pendente', d: 'Em "Para acompanhar" você vê o que precisa de atenção e vai direto para a área certa.' }
    ] },
    fornecedores: { name: 'Produtos em alta', steps: [
      { t: 'Pesquise um nicho', d: 'Digite o que você quer vender, como "garrafa térmica", e toque em Pesquisar.' },
      { t: 'Filtre os resultados', d: 'Em Filtros você limita o preço do fornecedor, as vendas mínimas e a reputação.' },
      { t: 'Compare os produtos', d: 'Cada card mostra vendas, fornecedor, o custo e o seu preço sugerido com a margem.' },
      { t: 'Monte o produto', d: 'Toque em Montar produto. Ele vai para Meus produtos, pronto para publicar.' }
    ] },
    produtos: { name: 'Meus produtos', steps: [
      { t: 'Seus produtos num só lugar', d: 'Veja status, custo, margem e preço de venda de cada produto.' },
      { t: 'Ajuste o anúncio', d: 'Toque no lápis para editar título, descrição e o seu preço de venda.' },
      { t: 'Publique no Mercado Livre', d: 'Com Publicar, o anúncio vai ao ar na sua conta conectada.' }
    ] },
    monitor: { name: 'Preços e estoque', steps: [
      { t: 'A Stark confere o fornecedor', d: 'Preço e estoque do fornecedor são consultados a cada 5 minutos.' },
      { t: 'Ative o estoque automático', d: 'A quantidade disponível passa a ser enviada ao seu anúncio. O seu preço de venda continua com você.' },
      { t: 'Consulte quando quiser', d: 'Consultar agora atualiza custo e estoque na hora.' }
    ] },
    pedidos: { name: 'Rastreamento', steps: [
      { t: 'Seus ganhos de relance', d: 'Lucro líquido, valor a receber e vendas aguardando compra no fornecedor.' },
      { t: 'Abra os detalhes da venda', d: 'Veja a entrega, o custo do fornecedor, a taxa do Mercado Livre e o rastreio.' },
      { t: 'Compre do fornecedor mais próximo', d: 'A Stark sugere fornecedores perto do comprador para a entrega chegar mais rápido.' }
    ] },
    atendimento: { name: 'Atendimento', steps: [
      { t: 'A pergunta chega', d: 'As perguntas dos compradores nos seus anúncios aparecem aqui.' },
      { t: 'A resposta já vem pronta', d: 'A Stark escreve a resposta com os dados do anúncio. Você lê e ajusta se quiser.' },
      { t: 'Revise e envie', d: 'Toque em Enviar resposta. A resposta automática vale nos planos que a incluem.' }
    ] },
    avaliacoes: { name: 'Avaliações', steps: [
      { t: 'O que os compradores dizem', d: 'Os comentários dos seus produtos publicados no Mercado Livre ficam reunidos aqui.' },
      { t: 'Use para melhorar o anúncio', d: 'Repare no que se repete nos comentários e ajuste fotos e descrição.' }
    ] },
    meus: { name: 'Meus fornecedores', steps: [
      { t: 'Adicione quem vende para você', d: 'Toque em Adicionar e salve nome, contato e prazo de envio do fornecedor.' },
      { t: 'Descubra fornecedores', d: 'Na aba Descobrir você encontra fornecedores ligados ao Mercado Livre.' },
      { t: 'Busque por nicho ou categoria', d: 'Pesquise pelo nome ou nicho e filtre por categoria para achar o fornecedor certo.' }
    ] },
    integracoes: { name: 'Integrações', steps: [
      { t: 'Veja o que está conectado', d: 'É pela conexão com o Mercado Livre que a Stark publica anúncios, lê pedidos e responde perguntas.' },
      { t: 'Abra o Mercado Livre', d: 'Veja a conta conectada, a situação e as permissões. Daqui você reconecta ou desconecta quando quiser.' },
      { t: 'Mais canais em breve', d: 'Shopee e outros apps aparecem aqui conforme forem liberados.' }
    ] },
    indique: { name: 'Indique e ganhe', steps: [
      { t: 'Copie o seu link', d: 'Cada pessoa que se cadastrar por ele fica ligada à sua conta.' },
      { t: 'Envie pelo WhatsApp', d: 'Mande o link para amigos e grupos com um toque.' },
      { t: 'Receba 50% todo mês', d: 'Você ganha metade de cada mensalidade paga, enquanto a pessoa continuar assinando. Saque quando houver saldo.' }
    ] },
    planos: { name: 'Planos', steps: [
      { t: 'Mensal ou anual', d: 'O plano anual tem 50% de desconto.' },
      { t: 'Seu plano atual', d: 'Os recursos são os mesmos em todos. Muda o tamanho do catálogo e o nível de automação. Cancele quando quiser.' }
    ] },
    conta: { name: 'Minha conta', steps: [
      { t: 'Seus dados', d: 'Nome, e-mail e documento. Toque em Editar para mudar.' },
      { t: 'Mantenha o acesso seguro', d: 'Troque a senha quando quiser.' }
    ] }
  };

  var ORDER = ['inicio', 'fornecedores', 'produtos', 'monitor', 'pedidos', 'atendimento', 'avaliacoes', 'meus', 'integracoes', 'indique', 'planos', 'conta'];
  var DUR = 7000, BASE = '/painel/tut/', MAN = null, manP = null;

  function manifest() {
    if (MAN) return Promise.resolve(MAN);
    if (!manP) manP = fetch(BASE + 'manifest.json', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (m) { MAN = m; return m; }).catch(function () { manP = null; return {}; });
    return manP;
  }

  /* ---------- estilo ---------- */
  var css = '' +
    '.lz-btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px 0 10px;border-radius:999px;border:1px solid var(--line2,#d4d4d2);background:var(--s1,#fff);color:var(--text,#0a0a0a);font:600 13px/1 Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap;flex:none;transition:transform .12s,border-color .2s}' +
    '.lz-btn:hover{border-color:var(--text,#0a0a0a)}.lz-btn:active{transform:scale(.97)}' +
    '.lz-btn i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--text,#0a0a0a);color:var(--s1,#fff)}' +
    '.lz-btn svg{width:9px;height:9px;margin-left:1px}' +
    '.lz-row{display:flex;justify-content:flex-end;margin:0 0 12px}' +
    '@media(max-width:700px){.main .mp-top .lz-btn,.main .ph .lz-btn{order:3}}' +
    '.lz-ov{position:fixed;inset:0;z-index:9980;display:grid;place-items:center;padding:16px;background:rgba(8,8,8,.62);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:lzf .3s ease}' +
    '@keyframes lzf{from{opacity:0}to{opacity:1}}' +
    '.lz-box{width:min(1040px,100%,max(560px,calc((100dvh - 310px) * 1.778 + 44px)));max-height:calc(100dvh - 24px);overflow:auto;border-radius:24px;background:var(--s1,#fff);color:var(--text,#0a0a0a);border:1px solid var(--line,#e5e5e3);box-shadow:0 40px 100px rgba(0,0,0,.38);font-family:Inter,system-ui,sans-serif;animation:lzu .5s cubic-bezier(.32,.72,0,1)}' +
    '@keyframes lzu{from{opacity:0;transform:translateY(18px) scale(.965)}to{opacity:1;transform:none}}' +
    '.lz-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px 0 22px}' +
    '.lz-hd b{font:600 13px/1 Inter,system-ui,sans-serif;color:var(--t2,#525252);letter-spacing:.03em}' +
    '.lz-x{width:36px;height:36px;border:0;border-radius:10px;background:none;color:var(--t2,#525252);cursor:pointer;display:grid;place-items:center}.lz-x:hover{background:var(--soft,#f3f3f3);color:var(--text,#0a0a0a)}' +
    '.lz-segs{display:flex;gap:5px;padding:12px 22px 0}' +
    '.lz-sg{flex:1;height:4px;border-radius:999px;background:var(--line,#e5e5e3);overflow:hidden;border:0;padding:0;cursor:pointer}.lz-sg i{display:block;height:100%;width:0;background:var(--text,#0a0a0a);border-radius:2px}.lz-sg.done i{width:100%}' +
    '.lz-st{position:relative;margin:14px 22px 0;aspect-ratio:16/9;border-radius:18px;background:#f4f4f2;border:1px solid var(--line,#e5e5e3);overflow:hidden;box-shadow:0 12px 36px rgba(0,0,0,.1)}' +
    '.lz-zm{position:absolute;inset:0;transform-origin:50% 50%;transition:transform 1.3s cubic-bezier(.32,.72,0,1)}' +
    '.lz-zm img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top left;display:block;user-select:none;-webkit-user-drag:none}' +
    '.lz-zm .lz-a{opacity:0;transition:opacity .6s cubic-bezier(.32,.72,0,1)}.lz-zm.go .lz-a{opacity:1}.lz-zm .lz-a:not([src]){display:none}' +
    '.lz-ring{position:absolute;z-index:3;pointer-events:none;border-radius:14px;border:2px solid rgba(255,255,255,.95);box-shadow:0 0 0 9999px rgba(10,10,10,0),0 6px 24px rgba(0,0,0,.18);opacity:0;transition:opacity .45s cubic-bezier(.32,.72,0,1),box-shadow .6s cubic-bezier(.32,.72,0,1)}' +
    '.lz-ring::after{content:attr(data-l);position:absolute;left:0;bottom:calc(100% + 10px);padding:6px 12px;border-radius:999px;background:rgba(10,10,10,.92);color:#fff;font:600 12px/1.2 Inter,system-ui,sans-serif;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.25)}' +
    '.lz-ring.low::after{bottom:auto;top:calc(100% + 10px)}.lz-ring.rt::after{left:auto;right:0}' +
    '.lz-ring.on{opacity:1;box-shadow:0 0 0 9999px rgba(10,10,10,.34),0 6px 24px rgba(0,0,0,.18)}' +
    '.lz-cur{position:absolute;z-index:4;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0;transition:transform 1.1s cubic-bezier(.32,.72,0,1),opacity .35s}.lz-cur.on{opacity:1}' +
    '.lz-cur i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.55);border:1.5px solid rgba(255,255,255,.95);box-shadow:0 4px 16px rgba(0,0,0,.3);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);transition:transform .25s cubic-bezier(.32,.72,0,1)}' +
    '.lz-cur.tap i{transform:scale(.78)}' +
    '.lz-cur::after{content:"";position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.6);transform:scale(.4);opacity:0}.lz-cur.tap::after{animation:lzt .7s cubic-bezier(.32,.72,0,1)}@keyframes lzt{0%{transform:scale(.5);opacity:.9}100%{transform:scale(2.4);opacity:0}}' +
    '.lz-ld{position:absolute;inset:0;display:grid;place-items:center;color:var(--t3,#737373);font-size:13px;background:#f4f4f2}.lz-ld[hidden]{display:none}' +
    '.lz-cap{padding:18px 22px 4px;min-height:100px}.lz-cap small{display:block;font-size:12px;font-weight:600;color:var(--t3,#737373);letter-spacing:.02em}.lz-cap h3{margin:4px 0 4px;font:600 21px/1.25 "Inter Tight",Inter,system-ui,sans-serif;letter-spacing:-.01em}.lz-cap p{margin:0;font-size:15.5px;line-height:1.5;color:var(--t2,#525252);max-width:760px}.lz-cap>*{animation:lzfade .6s cubic-bezier(.32,.72,0,1) backwards}.lz-cap h3{animation-delay:.05s}.lz-cap p{animation-delay:.1s}@keyframes lzfade{from{opacity:0;transform:translateY(8px);filter:blur(4px)}}' +
    '.lz-ct{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 22px 20px}.lz-ct>div{display:flex;gap:8px}' +
    '.lz-b{height:44px;min-width:44px;padding:0 18px;border-radius:999px;border:1px solid var(--line2,#d4d4d2);background:transparent;color:var(--text,#0a0a0a);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}.lz-b:active{transform:scale(.97)}.lz-b[disabled]{opacity:.4;cursor:default}.lz-b.p{background:#0a0a0a;border-color:#0a0a0a;color:#fff}html[data-th=dark] .lz-b.p{background:#fdfdfc;border-color:#fdfdfc;color:#0a0a0a}' +
    '@media(max-width:700px){.lz-ov{align-items:end;padding:0}.lz-box{border-radius:20px 20px 0 0;max-height:96dvh;width:100%!important;padding-bottom:env(safe-area-inset-bottom)}.lz-st{aspect-ratio:390/560;margin:12px 14px 0}.lz-segs,.lz-hd,.lz-cap,.lz-ct{padding-left:16px;padding-right:16px}.lz-cap{min-height:96px}.lz-cap h3{font-size:19px}.lz-cap p{font-size:14.5px}}' +
    '@media(max-width:700px) and (max-height:760px){.lz-st{aspect-ratio:390/470}}' +
    '@media(prefers-reduced-motion:reduce){.lz-ov,.lz-box,.lz-cap>*,.lz-cur::after{animation:none!important}.lz-zm,.lz-cur{transition:none}.lz-cur{display:none}}';

  function addCss() {
    if (document.getElementById('lz-css')) return;
    var st = document.createElement('style'); st.id = 'lz-css'; st.textContent = css; document.head.appendChild(st);
  }

  /* ---------- player ---------- */
  var root = null, lastFocus = null;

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
    var lesson = L[k], steps = lesson.steps, n = steps.length, i = 0, t = 0, playing = true, raf = 0, last = 0, phase = 0, man = {};
    var mode = window.innerWidth < 700 ? 'm' : 'd';
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    lastFocus = document.activeElement;
    root = document.createElement('div'); root.className = 'lz-ov';
    root.innerHTML = '<div class="lz-box" role="dialog" aria-modal="true" aria-label="Tutorial: ' + lesson.name + '">' +
      '<div class="lz-hd"><b>TUTORIAL · ' + lesson.name.toUpperCase() + '</b><button type="button" class="lz-x" aria-label="Fechar tutorial"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="lz-segs">' + steps.map(function (s, j) { return '<button type="button" class="lz-sg" aria-label="Passo ' + (j + 1) + '"><i></i></button>'; }).join('') + '</div>' +
      '<div class="lz-st"><div class="lz-zm"><img class="lz-b0" alt="" draggable="false"><img class="lz-a" alt="" draggable="false"><div class="lz-ring"></div><div class="lz-cur"><i></i></div></div><div class="lz-ld">Carregando…</div></div>' +
      '<div class="lz-cap"><small></small><h3></h3><p></p></div>' +
      '<div class="lz-ct"><button type="button" class="lz-b lz-pl" aria-label="Pausar"></button><div><button type="button" class="lz-b lz-pv">Voltar</button><button type="button" class="lz-b p lz-nx">Próximo</button></div></div></div>';
    document.body.appendChild(root);
    var box = root.querySelector('.lz-box'), stage = root.querySelector('.lz-st'), zm = root.querySelector('.lz-zm'),
        im0 = root.querySelector('.lz-b0'), im1 = root.querySelector('.lz-a'), ring = root.querySelector('.lz-ring'), pc = root.querySelector('.lz-cur'),
        ld = root.querySelector('.lz-ld'), segs = root.querySelectorAll('.lz-sg'),
        pl = root.querySelector('.lz-pl'), pv = root.querySelector('.lz-pv'), nx = root.querySelector('.lz-nx');
    var PLAY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>Continuar',
        PAUSE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>Pausar',
        AGAIN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 109-9 9 9 0 00-6.7 3M3 4v5h5"/></svg>Rever';

    function ent() { return ((man[k] || {})[String(i)] || {})[mode] || {}; }
    function src(j, after) { return BASE + k + '-' + j + '-' + mode + (after ? 'a' : '') + '.webp'; }

    function go(j) {
      i = Math.max(0, Math.min(n - 1, j)); t = 0; phase = 0;
      var s = steps[i], e = ent();
      zm.classList.remove('go'); ring.classList.remove('on'); pc.classList.remove('on', 'tap');
      zm.style.transform = 'none';
      im1.removeAttribute('src');
      ld.hidden = false; ld.textContent = 'Carregando…'; im0.onload = function () { ld.hidden = true; }; im0.onerror = function () { ld.textContent = 'Imagem indisponível'; };
      im0.src = src(i);
      if (e.after) { im1.src = src(i, true); }
      var cap = root.querySelector('.lz-cap'), c2 = cap.cloneNode(true); cap.parentNode.replaceChild(c2, cap);
      c2.querySelector('small').textContent = 'Passo ' + (i + 1) + ' de ' + n;
      c2.querySelector('h3').textContent = s.t; c2.querySelector('p').textContent = s.d;
      segs.forEach(function (g, q) { g.classList.toggle('done', q < i); g.firstChild.style.width = q < i ? '100%' : '0'; });
      pv.disabled = i === 0;
      nx.textContent = i === n - 1 ? 'Concluir' : 'Próximo';
      if (i + 1 < n) { var pre = new Image(); pre.src = src(i + 1); }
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
      if (!playing || ld.hidden === false) return;
      t += dt;
      var e = ent(), r = e.rect;
      segs[i].firstChild.style.width = Math.min(100, t / DUR * 100) + '%';
      if (!reduce && r) {
        var sw = stage.clientWidth, sh = stage.clientHeight, cx = (r[0] + r[2] / 2) / 100, cy = (r[1] + r[3] / 2) / 100;
        if (phase === 0 && t > 700) {
          phase = 1;
          var z = mode === 'd' && r[2] < 40 ? 1.22 : 1;
          if (z > 1) {
            var ox = Math.min(0.78, Math.max(0.22, cx)) * 100, oy = Math.min(0.78, Math.max(0.22, cy)) * 100;
            zm.style.transformOrigin = ox + '% ' + oy + '%'; zm.style.transform = 'scale(' + z + ')';
          }
          pc.style.transition = 'none'; pc.style.transform = 'translate(' + (sw * Math.min(.95, cx + .2)) + 'px,' + (sh * Math.min(.95, cy + .25)) + 'px)'; void pc.offsetWidth;
          pc.classList.add('on'); pc.style.transition = '';
          pc.style.transform = 'translate(' + (sw * (r[0] + r[2] * 0.55) / 100) + 'px,' + (sh * (r[1] + r[3] * 0.55) / 100) + 'px)';
          ring.style.left = (r[0] / 100 * sw - 4) + 'px'; ring.style.top = (r[1] / 100 * sh - 4) + 'px';
          ring.style.width = (r[2] / 100 * sw + 8) + 'px'; ring.style.height = (r[3] / 100 * sh + 8) + 'px';
          ring.classList.toggle('low', r[1] < 14); ring.classList.toggle('rt', r[0] + r[2] > 82);
          ring.setAttribute('data-l', e.after ? 'Toque aqui' : 'Olhe aqui'); ring.classList.add('on');
        } else if (phase === 1 && t > 2000) {
          phase = 2;
          if (e.after) { pc.classList.add('tap'); zm.classList.add('go'); }
        } else if (phase === 2 && t > 2700) {
          phase = 3; pc.classList.remove('on', 'tap'); ring.classList.remove('on');
        }
      } else if (reduce && e.after && phase === 0 && t > 900) { phase = 3; zm.classList.add('go'); }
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
    segs.forEach(function (g, q) { g.onclick = function () { playing = true; go(q); }; });
    pv.onclick = function () { playing = true; go(i - 1); };
    nx.onclick = function () { if (i >= n - 1) close(); else { playing = true; go(i + 1); } };
    pl.onclick = function () {
      if (i === n - 1 && t >= DUR && !playing) { playing = true; go(0); return; }
      playing = !playing; syncPlay();
    };
    document.addEventListener('keydown', onKey);
    root.querySelector('.lz-x').focus({ preventScroll: true });
    manifest().then(function (m) { man = m || {}; if (!root) return; go(at || 0); raf = requestAnimationFrame(tick); });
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
