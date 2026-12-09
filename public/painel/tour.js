/* Tutorial guiado do painel: aparece uma vez após o primeiro acesso, pode ser pulado.
   Para rever: abra o painel com #tutorial no endereço ou chame window.starkTour.start(). */
(function () {
  'use strict';
  var STEPS = [
    { t: 'Bem-vindo à Stark', b: 'Sem estoque, sem complicação', d: 'Em cerca de 1 minuto você vê, área por área, como vender no Mercado Livre sem ter estoque.' },
    { k: 'inicio', t: 'Início', b: 'Tudo num lugar só', d: 'O resumo da sua operação: vendas por período (hoje, ontem, 7 ou 30 dias), pedidos recentes e perguntas que esperam resposta.' },
    { k: 'fornecedores', t: 'Produtos em alta', b: 'Ache o produto certo', d: 'Pesquise um nicho, filtre os resultados e monte o anúncio de um produto com um clique.' },
    { k: 'produtos', t: 'Meus produtos', b: 'Do anúncio à sua loja', d: 'Seus anúncios prontos para publicar no Mercado Livre. Acompanhe o status, ajuste o preço e importe os produtos que você já tem na loja.' },
    { k: 'monitor', t: 'Preços e estoque', b: 'Menos risco de vender o que acabou', d: 'A Stark consulta o fornecedor a cada 5 minutos. Ative o estoque automático para enviar a quantidade disponível ao seu anúncio. O seu preço de venda continua sob o seu controle.' },
    { k: 'pedidos', t: 'Rastreamento', b: 'Entrega mais rápida', d: 'Suas vendas do Mercado Livre com envio e código de rastreio. Em cada venda você vê sugestões de fornecedores próximos do comprador, para a entrega chegar mais rápido.' },
    { k: 'atendimento', t: 'Atendimento', b: 'Responda mais rápido', d: 'As perguntas dos compradores nos seus anúncios chegam com uma resposta pronta da Stark. Você revisa e envia. A resposta automática está disponível nos planos que a incluem.' },
    { k: 'avaliacoes', t: 'Avaliações', b: 'Saiba o que os compradores dizem', d: 'Os comentários dos compradores nos seus produtos publicados no Mercado Livre, em um só lugar.' },
    { k: 'meus', t: 'Meus fornecedores', b: 'Fornecedores organizados', d: 'Guarde quem vende para você e encontre novos fornecedores ligados ao Mercado Livre, com filtro por categoria.' },
    { k: 'integracoes', t: 'Integrações', b: 'O passo que libera tudo', d: 'Conecte a Stark ao Mercado Livre. É por essa conexão que ela publica anúncios, lê pedidos e responde perguntas. Você pode desconectar quando quiser.' },
    { k: 'indique', t: 'Indique e ganhe', b: 'Renda extra todo mês', d: 'Compartilhe o seu link e receba 50% de cada mensalidade paga por quem entrar por ele, enquanto a pessoa continuar assinando.' },
    { k: 'planos', t: 'Planos', b: 'Comece pelo que cabe em você', d: 'Os recursos de operação são os mesmos em todos os planos. O que muda é o tamanho do catálogo e o nível de automação. Você pode cancelar quando quiser.' },
    { k: 'configuracoes', t: 'Configurações', b: 'Do seu jeito', d: 'Sua conta, sua operação e suas integrações em um lugar.' },
    { k: 'conta', t: 'Minha conta', b: 'Seu acesso seguro', d: 'Seus dados, sua assinatura e a segurança do acesso.' },
    { final: true, t: 'Tudo pronto para vender', b: 'Falta só um passo' }
  ];
  var ME = null;
  function finalCopy() {
    var act = ME && ME.subscription && ME.subscription.active, ml = ME && ME.ml;
    if (!act) return { d: 'Você viu como a Stark funciona. Para conectar o Mercado Livre e usar tudo isso, escolha um plano. Você pode cancelar quando quiser.', cta: 'Escolher meu plano', go: '#planos', trust: 'Pix ou cartão · Cancele quando quiser' };
    if (!ml) return { d: 'Agora conecte o Mercado Livre em Integrações. Depois disso, é só montar ou importar seu primeiro produto.', cta: 'Conectar Mercado Livre', go: '#integracoes', alt: null };
    return { d: 'Sua conta já está conectada. Monte ou importe seu primeiro produto e publique.', cta: 'Buscar meu primeiro produto', go: '#fornecedores', alt: null };
  }

  var css = '' +
    '.tr-ov{position:fixed;inset:0;z-index:9990;background:transparent;transition:background .3s}' +
    '.tr-ov.dim{background:rgba(8,8,8,.62)}' +
    '.tr-spot{position:fixed;z-index:9991;border-radius:12px;pointer-events:none;box-shadow:0 0 0 9999px rgba(8,8,8,.62),0 0 0 2px rgba(255,255,255,.9);transition:top .38s cubic-bezier(.2,.8,.2,1),left .38s cubic-bezier(.2,.8,.2,1),width .38s cubic-bezier(.2,.8,.2,1),height .38s cubic-bezier(.2,.8,.2,1),opacity .2s}' +
    '.tr-spot.off{opacity:0;box-shadow:none}' +
    '.tr-card{position:fixed;z-index:9992;box-sizing:border-box;width:min(360px,calc(100vw - 24px));padding:18px 18px 14px;border-radius:16px;background:var(--s1,#fff);color:var(--text,#0a0a0a);border:1px solid var(--line,#e5e5e3);box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:Inter,system-ui,sans-serif;transition:top .38s cubic-bezier(.2,.8,.2,1),left .38s cubic-bezier(.2,.8,.2,1)}' +
    '.tr-card.in{animation:trin .32s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes trin{from{opacity:0;transform:translate(var(--dx,0),10px) scale(.98)}to{opacity:1;transform:none}}' +
    '.tr-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:12px;font-weight:600;color:var(--t3,#737373);letter-spacing:.02em}' +
    '.tr-skip{border:0;background:none;color:var(--t2,#525252);font:600 13px Inter,system-ui,sans-serif;padding:6px 4px;cursor:pointer;border-radius:8px}' +
    '.tr-skip:hover{color:var(--text,#0a0a0a)}' +
    '.tr-card h3{margin:0 0 6px;font:600 18px/1.25 "Inter Tight",Inter,system-ui,sans-serif;color:inherit}' +
    '.tr-card p{margin:0;font-size:14.5px;line-height:1.55;color:var(--t2,#525252)}' +
    '.tr-bar{height:3px;border-radius:2px;background:var(--line,#e5e5e3);margin:14px 0 12px;overflow:hidden}' +
    '.tr-bar i{display:block;height:100%;width:0;background:var(--text,#0a0a0a);border-radius:2px;transition:width .38s cubic-bezier(.2,.8,.2,1)}' +
    '.tr-act{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.tr-vid{margin-right:auto}' +
    '.tr-b{height:40px;padding:0 16px;border-radius:10px;border:1px solid var(--line2,#d4d4d2);background:transparent;color:var(--text,#0a0a0a);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;transition:transform .12s,background .15s}' +
    '.tr-b:active{transform:scale(.97)}' +
    '.tr-b.p{background:#0a0a0a;border-color:#0a0a0a;color:#fff}' +
    '.tr-b[hidden]{display:none}' +
    'html[data-th=dark] .tr-card{background:#171716;border-color:#2a2a29;color:#ececea}' +
    'html[data-th=dark] .tr-card p{color:#b8b8b5}' +
    'html[data-th=dark] .tr-b.p{background:#fdfdfc;border-color:#fdfdfc;color:#0a0a0a}' +
    'html[data-th=dark] .tr-b{color:#ececea;border-color:#3a3a38}' +
    '@media(max-width:899px){.tr-card{left:12px!important;right:12px;top:auto!important;bottom:calc(12px + env(safe-area-inset-bottom));width:auto}}' +
    '@media(max-width:899px){.tr-card.tm{top:calc(12px + env(safe-area-inset-top))!important;bottom:auto}}' +
    '.tr-main{display:block}.tr-conf{display:none}' +
    '.tr-card.conf .tr-main{display:none}.tr-card.conf .tr-conf{display:block;animation:trin .25s ease}' +
    '.tr-conf h3{margin:0 0 6px}.tr-conf .tr-act{margin-top:14px}' +
    '.tr-chip{display:inline-flex;align-items:center;gap:6px;margin:0 0 8px;padding:4px 10px 4px 8px;border-radius:999px;background:rgba(22,163,74,.14);color:#15803d;font:600 12px Inter,system-ui,sans-serif;animation:trchip .5s cubic-bezier(.2,.8,.2,1) both .08s}' +
    '.tr-chip:before{content:"";width:6px;height:6px;border-radius:50%;background:#16a34a;animation:trpulse 1.4s ease-in-out infinite}' +
    '@keyframes trchip{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}' +
    '@keyframes trpulse{0%,100%{box-shadow:0 0 0 0 rgba(22,163,74,.5)}50%{box-shadow:0 0 0 5px rgba(22,163,74,0)}}' +
    '.tr-card.in h3{animation:trtx .4s cubic-bezier(.2,.8,.2,1) both .12s}.tr-card.in p{animation:trtx .4s cubic-bezier(.2,.8,.2,1) both .2s}' +
    '@keyframes trtx{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '.tr-auto{height:2px;border-radius:2px;background:transparent;margin:12px 0 0;overflow:hidden}' +
    '.tr-auto i{display:block;height:100%;width:0;background:#16a34a}' +
    '.tr-auto.run i{animation:trauto 9s linear forwards}' +
    '@keyframes trauto{from{width:0}to{width:100%}}' +
    '.tr-card.paused .tr-auto i,.tr-card:hover .tr-auto i{animation-play-state:paused}' +
    '.tr-pause{border:0;background:none;color:var(--t2,#525252);font:600 12px Inter,system-ui,sans-serif;padding:6px 4px;cursor:pointer}' +
    '.tr-cta{display:block;width:100%;height:48px;margin:14px 0 0;border-radius:12px;border:0;background:#16a34a;color:#fff;font:600 15.5px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 22px rgba(22,163,74,.35);animation:trcta 2.2s ease-in-out infinite}' +
    '.tr-cta:active{transform:scale(.98)}.tr-cta[hidden]{display:none}' +
    '@keyframes trcta{0%,100%{box-shadow:0 8px 22px rgba(22,163,74,.35)}50%{box-shadow:0 8px 30px rgba(22,163,74,.6)}}' +
    'html[data-th=dark] .tr-chip{color:#4ade80;background:rgba(74,222,128,.14)}' +
    '.tr-ok{display:none}' +
    '.tr-card.final .tr-ok{display:grid;place-items:center;width:56px;height:56px;margin:2px auto 12px;border-radius:50%;background:rgba(22,163,74,.14);color:#16a34a;animation:trpop .55s cubic-bezier(.22,1,.36,1) both}' +
    '.tr-card.final .tr-ok path{stroke-dasharray:30;stroke-dashoffset:30;animation:trdraw .45s ease-out .3s forwards}' +
    '@keyframes trpop{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:none}}@keyframes trdraw{to{stroke-dashoffset:0}}' +
    '.tr-card.final{text-align:center;padding-top:16px}.tr-card.final .tr-top{justify-content:center;margin-bottom:6px}' +
    '.tr-card.final .tr-n,.tr-card.final .tr-skip,.tr-card.final .tr-pause{display:none}' +
    '.tr-card.final .tr-bar,.tr-card.final .tr-auto{display:none}' +
    '.tr-card.final h3{font-size:21px;margin-bottom:8px}.tr-card.final p{max-width:300px;margin-left:auto;margin-right:auto}' +
    '.tr-card.final .tr-cta{margin-top:18px;animation:none;box-shadow:0 6px 18px rgba(22,163,74,.3)}' +
    '.tr-tr{margin:10px 0 0!important;font-size:12.5px!important;color:var(--t3,#737373)!important}.tr-tr[hidden]{display:none}' +
    'html .tr-card.final .tr-act{justify-content:center;gap:4px;margin-top:6px}' +
    'html .tr-card.final .tr-act .tr-b,html[data-th=dark] .tr-card.final .tr-act .tr-b.p{border:0!important;background:none!important;height:38px;padding:0 14px;font-weight:500;color:var(--t2,#737373)!important}' +
    'html .tr-card.final .tr-act .tr-b:hover{color:var(--text,#0a0a0a)!important}' +
    '.tr-spot::after{content:"";position:absolute;inset:-3px;border-radius:15px;border:2px solid rgba(255,255,255,.85);animation:trring 1.8s ease-out infinite}' +
    '.tr-spot.off::after{display:none}' +
    '@keyframes trring{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.1)}}' +
    '.tr-cur{position:fixed;z-index:9994;left:0;top:0;width:26px;height:26px;pointer-events:none;opacity:0;transition:transform .75s cubic-bezier(.45,.05,.2,1),opacity .25s;filter:drop-shadow(0 3px 6px rgba(0,0,0,.45))}' +
    '.tr-cur.on{opacity:1}.tr-cur svg{display:block;width:26px;height:26px}' +
    '.tr-cur::after{content:"";position:absolute;left:-7px;top:-7px;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.6);transform:scale(0);opacity:0}' +
    '.tr-cur.tap::after{animation:trtap .45s ease-out}' +
    '@keyframes trtap{0%{transform:scale(.2);opacity:.95}100%{transform:scale(2.3);opacity:0}}' +
    '#m.trfx{animation:trfx .55s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes trfx{from{opacity:.35;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '@media(prefers-reduced-motion:reduce){.tr-spot,.tr-card,.tr-bar i,.tr-ov{transition:none}.tr-card.in{animation:none}.tr-cur{display:none}.tr-spot::after{animation:none}#m.trfx{animation:none}.tr-card.in h3,.tr-card.in p,.tr-chip,.tr-cta,.tr-chip:before{animation:none}}';

  var root, spot, card, ov, cur, i = 0, running = false, back = '', tm = [];

  function visible(el) { return el && el.offsetParent !== null && el.getBoundingClientRect().width > 0; }

  var ph = 0; /* 1 = mostrando o item do menu, 2 = mostrando a página aberta */

  function vis(sel) { var e = document.querySelector(sel); return visible(e) ? e : null; }
  function sheetNeeded(k) { return window.innerWidth < 900 && !document.querySelector('#tabs a[href="#' + k + '"]'); }
  function menuLink(k) {
    if (window.innerWidth >= 900) return vis('.side a[href="#' + k + '"]');
    return vis('#tabs a[href="#' + k + '"]') || vis('.msh:not([hidden]) .msh-s a[href="#' + k + '"]');
  }
  function heading() {
    var m = document.getElementById('m');
    var h = m && (m.querySelector('.mp-top') || m.querySelector('.ph') || m.querySelector('h1'));
    return visible(h) ? h : null;
  }
  function closeSheet() {
    var sh = document.getElementById('msh');
    if (sh && !sh.hidden) { var x = sh.querySelector('.msh-x') || sh.querySelector('.msh-b'); if (x) x.click(); }
  }
  function targetFor(s) {
    if (!s.k) return null;
    return ph === 1 ? (menuLink(s.k) || heading()) : (heading() || menuLink(s.k));
  }

  function place() {
    if (!running) return;
    var s = STEPS[i], t = targetFor(s), W = window.innerWidth, H = window.innerHeight;
    if (t) {
      if (ph !== 1) t.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      var r = t.getBoundingClientRect(), p = 6;
      spot.classList.remove('off'); ov.classList.remove('dim');
      spot.style.top = (r.top - p) + 'px'; spot.style.left = (r.left - p) + 'px';
      spot.style.width = (r.width + p * 2) + 'px'; spot.style.height = (r.height + p * 2) + 'px';
      card.classList.toggle('tm', W < 900 && ph === 1 && r.top + r.height / 2 > H / 2);
    } else {
      spot.classList.add('off'); ov.classList.add('dim'); card.classList.remove('tm');
    }
    if (W >= 900) {
      var cw = Math.min(360, W - 24), ch = card.offsetHeight, left, top;
      if (!t) { left = (W - cw) / 2; top = (H - ch) / 2; }
      else {
        var r2 = t.getBoundingClientRect();
        if (r2.right + 16 + cw <= W && r2.width < W * 0.4) { left = r2.right + 16; top = r2.top + r2.height / 2 - ch / 2; }
        else { left = Math.min(Math.max(12, r2.left), W - cw - 12); top = r2.bottom + 16; if (top + ch > H - 12) top = Math.max(12, r2.top - ch - 16); }
      }
      card.style.left = Math.max(12, Math.min(left, W - cw - 12)) + 'px';
      card.style.top = Math.max(12, Math.min(top, H - ch - 12)) + 'px';
    }
  }

  function later(fn, ms) { tm.push(setTimeout(fn, ms)); }
  function clearT() { tm.forEach(clearTimeout); tm = []; }

  /* Abre a aba de verdade: primeiro destaca o item do menu, depois clica nele. */
  function show(n) {
    var prevI = i; i = Math.max(0, Math.min(STEPS.length - 1, n));
    var s = STEPS[i], last = i === STEPS.length - 1;
    clearT(); cur.classList.remove('on', 'tap'); card.style.setProperty('--dx', (i >= prevI ? 14 : -14) + 'px');
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    card.classList.remove('conf');
    var fin = s.final ? finalCopy() : null, desc = s.d;
    if (i === 0 && ME && !(ME.subscription && ME.subscription.active)) desc += ' Você está na prévia da plataforma. Para conectar suas contas e usar, escolha um plano.';
    card.querySelector('.tr-n').textContent = (i + 1) + ' de ' + STEPS.length;
    card.querySelector('.tr-chip').textContent = s.b || '';
    card.querySelector('h3').textContent = s.t;
    card.querySelector('p').textContent = fin ? fin.d : desc;
    card.querySelector('.tr-bar i').style.width = ((i + 1) / STEPS.length * 100) + '%';
    card.querySelector('.tr-prev').hidden = i === 0 || !!fin;
    card.querySelector('.tr-vid').hidden = !(s.k && window.starkLessons && window.starkLessons.has(s.k));
    card.classList.toggle('final', !!fin);
    var tr = card.querySelector('.tr-tr'); tr.hidden = !(fin && fin.trust); if (fin && fin.trust) tr.textContent = fin.trust;
    var cta = card.querySelector('.tr-cta'); cta.hidden = !fin;
    if (fin) { cta.textContent = fin.cta; cta.onclick = function () { var g = fin.go; end(); setTimeout(function () { location.hash = g; }, 60); }; }
    var au = card.querySelector('.tr-auto'); au.classList.remove('run'); void au.offsetWidth; if (!fin) au.classList.add('run');
    card.querySelector('.tr-pause').hidden = !!fin;
    var nx = card.querySelector('.tr-next');
    nx.textContent = i === 0 ? 'Começar tour' : last ? 'Agora não' : 'Próximo';
    card.querySelector('.tr-skip').hidden = last;
    nx.focus({ preventScroll: true });
    if (!s.k) { ph = 0; closeSheet(); place(); later(place, 450); return; }
    ph = 1;
    if (sheetNeeded(s.k)) { var sh = document.getElementById('msh'), tb = document.getElementById('tmore'); if (sh && sh.hidden && tb) tb.click(); }
    else closeSheet();
    place(); later(place, 380);
    later(function () { moveCursor(menuLink(s.k)); }, 420);
    later(function () { cur.classList.add('tap'); }, 1150);
    later(function () {
      var a = menuLink(s.k);
      if (location.hash.replace('#', '') !== s.k) { if (a) a.click(); else location.hash = '#' + s.k; }
      cur.classList.remove('on', 'tap');
      var mm = document.getElementById('m'); if (mm) { mm.classList.remove('trfx'); void mm.offsetWidth; mm.classList.add('trfx'); later(function () { mm.classList.remove('trfx'); }, 700); }
      ph = 2; place(); later(place, 450); later(place, 1200);
    }, 1350);
  }

  /* Cursor animado: sai do cartão, vai até o item do menu e "toca" nele. */
  function moveCursor(t) {
    if (!t || !cur) return;
    var rc = card.getBoundingClientRect(), r = t.getBoundingClientRect();
    cur.style.transition = 'none';
    cur.style.transform = 'translate(' + (rc.left + rc.width / 2) + 'px,' + (rc.top + rc.height / 2) + 'px)';
    void cur.offsetWidth; cur.classList.add('on'); cur.style.transition = '';
    cur.style.transform = 'translate(' + (r.left + r.width * 0.55) + 'px,' + (r.top + r.height * 0.5) + 'px)';
  }

  function mark() {
    try { fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var e = d && d.account && d.account.email; if (e) localStorage.setItem('stark-tour-v1:' + e, '1'); }).catch(function () {}); } catch (e) {}
  }

  function end(done) {
    if (!running) return;
    running = false; clearT(); closeSheet();
    document.removeEventListener('keydown', onKey); window.removeEventListener('resize', place);
    root.classList.add('out'); root.style.opacity = '0'; root.style.transition = 'opacity .2s';
    setTimeout(function () { root.remove(); }, 220);
    if (done !== false) { mark(); setTimeout(function () { document.dispatchEvent(new Event('stark-tour-end')); }, 600); }
    if (back && STEPS.some(function (s) { return s.k && '#' + s.k === location.hash; })) location.hash = back || '#inicio';
  }

  function onKey(e) {
    if (e.key === 'Escape') end(); else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft' && i > 0) show(i - 1);
  }
  function next() { if (i >= STEPS.length - 1) end(); else show(i + 1); }

  function start() {
    if (running) return;
    var st = document.getElementById('tr-css');
    if (!st) { st = document.createElement('style'); st.id = 'tr-css'; st.textContent = css; document.head.appendChild(st); }
    back = location.hash && location.hash !== '#tutorial' ? location.hash : '#inicio';
    root = document.createElement('div'); root.id = 'tr-root';
    root.innerHTML = '<div class="tr-ov dim"></div><div class="tr-spot off"></div>' +
      '<div class="tr-cur"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 2 4 7-3 1-4-7-5 4z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg></div>' +
      '<div class="tr-card" role="dialog" aria-modal="true" aria-label="Tutorial do painel">' +
      '<div class="tr-main"><div class="tr-top"><span class="tr-n"></span><span><button type="button" class="tr-pause">Pausar</button><button type="button" class="tr-skip">Pular tutorial</button></span></div>' +
      '<div class="tr-ok" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><span class="tr-chip"></span><h3></h3><p></p><div class="tr-auto"><i></i></div><div class="tr-bar"><i></i></div>' +
      '<button type="button" class="tr-cta" hidden></button>' +
      '<p class="tr-tr" hidden></p>' +
      '<div class="tr-act"><button type="button" class="tr-b tr-vid" hidden>▶ Ver em vídeo</button><button type="button" class="tr-b tr-prev">Voltar</button><button type="button" class="tr-b p tr-next"></button></div></div>' +
      '<div class="tr-conf"><h3>Falta pouco para você começar</h3><p class="tr-cp"></p><div class="tr-act"><button type="button" class="tr-b tr-out">Pular mesmo assim</button><button type="button" class="tr-b p tr-stay">Continuar tutorial</button></div></div></div>';
    document.body.appendChild(root);
    cur = root.querySelector('.tr-cur'); ov = root.querySelector('.tr-ov'); spot = root.querySelector('.tr-spot'); card = root.querySelector('.tr-card');
    card.querySelector('.tr-skip').onclick = function () {
      var left = STEPS.length - 1 - i;
      if (i >= STEPS.length - 1 || left < 1) { end(); return; }
      card.querySelector('.tr-cp').textContent = 'Faltam só ' + left + (left === 1 ? ' área' : ' áreas') + ' e leva menos de 1 minuto. Depois você já sabe usar tudo.';
      card.classList.add('conf'); card.querySelector('.tr-stay').focus({ preventScroll: true });
    };
    card.querySelector('.tr-stay').onclick = function () { card.classList.remove('conf'); };
    card.querySelector('.tr-out').onclick = function () { end(); };
    card.querySelector('.tr-pause').onclick = function () { var p = card.classList.toggle('paused'); this.textContent = p ? 'Continuar' : 'Pausar'; };
    card.querySelector('.tr-auto i').addEventListener('animationend', function () { if (running && !card.classList.contains('conf') && i < STEPS.length - 1) next(); });
    card.querySelector('.tr-vid').onclick = function () { var k = STEPS[i].k; end(); setTimeout(function () { if (window.starkLessons) window.starkLessons.open(k); }, 260); };
    card.querySelector('.tr-prev').onclick = function () { if (i > 0) show(i - 1); };
    card.querySelector('.tr-next').onclick = next;
    running = true;
    try { fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { ME = d; if (running && (i === 0 || i === STEPS.length - 1)) show(i); }).catch(function () {}); } catch (e) {}
    document.addEventListener('keydown', onKey); window.addEventListener('resize', place);
    show(0);
  }

  window.starkTour = { start: start, end: end };

  function auto() {
    if (location.hash === '#tutorial') { location.hash = '#inicio'; setTimeout(start, 500); return; }
    fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var e = d && d.account && d.account.email; if (!e) return;
      var done = false; try { done = localStorage.getItem('stark-tour-v1:' + e) === '1'; } catch (x) {}
      if (!done) setTimeout(function () { if (!document.querySelector('.rf-ov')) start(); }, 1400);
    }).catch(function () {});
  }
  window.addEventListener('hashchange', function () { if (location.hash === '#tutorial') { location.hash = '#inicio'; setTimeout(start, 500); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
