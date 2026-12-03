/* Tutorial guiado do painel: aparece uma vez após o primeiro acesso, pode ser pulado.
   Para rever: abra o painel com #tutorial no endereço ou chame window.starkTour.start(). */
(function () {
  'use strict';
  var STEPS = [
    { t: 'Bem-vindo à Stark', d: 'Em cerca de 2 minutos mostramos cada área do painel e para que ela serve. Você pode pular quando quiser.' },
    { k: 'inicio', t: 'Início', d: 'O resumo da sua operação: vendas por período (hoje, ontem, 7 ou 30 dias), pedidos recentes e perguntas que esperam resposta.' },
    { k: 'fornecedores', t: 'Buscar produtos', d: 'Pesquise um nicho, filtre os resultados e monte o anúncio de um produto com um clique.' },
    { k: 'produtos', t: 'Meus produtos', d: 'Seus anúncios prontos para publicar no Mercado Livre. Aqui você acompanha o status, ajusta o preço e importa os produtos que já tem na sua loja.' },
    { k: 'monitor', t: 'Preços e estoque', d: 'A Stark consulta o fornecedor a cada 5 minutos. Ative o estoque automático para enviar a quantidade disponível ao seu anúncio. O seu preço de venda continua sob o seu controle.' },
    { k: 'pedidos', t: 'Rastreamento', d: 'Suas vendas do Mercado Livre com envio e código de rastreio. Em cada venda você vê sugestões de fornecedores próximos do comprador, para a entrega chegar mais rápido.' },
    { k: 'atendimento', t: 'Atendimento', d: 'As perguntas dos compradores nos seus anúncios chegam aqui com uma resposta pronta da Stark. Você revisa e envia. A resposta automática está disponível nos planos que a incluem.' },
    { k: 'avaliacoes', t: 'Avaliações', d: 'Os comentários dos compradores nos seus produtos publicados no Mercado Livre, em um só lugar.' },
    { k: 'calculadora', t: 'Calculadora mágica', d: 'Mostra o lucro final de cada produto, já descontando tarifa, impostos, frete e custos. Ajuste as taxas da sua categoria e tudo é recalculado.' },
    { k: 'meus', t: 'Meus fornecedores', d: 'Guarde quem vende para você e encontre novos fornecedores ligados ao Mercado Livre, com filtro por categoria.' },
    { k: 'notas', t: 'Minhas notas', d: 'Anotações privadas sobre pedidos, fornecedores e tarefas. São lembretes da sua operação, não notas fiscais.' },
    { k: 'integracoes', t: 'Integrações', d: 'Conecte a Stark ao Mercado Livre. É por essa conexão que ela publica anúncios, lê pedidos e responde perguntas. Você pode desconectar quando quiser.' },
    { k: 'indique', t: 'Indique e ganhe', d: 'Compartilhe o seu link e receba 50% de cada mensalidade paga por quem entrar por ele, enquanto a pessoa continuar assinando.' },
    { k: 'planos', t: 'Planos', d: 'Os recursos de operação são os mesmos em todos os planos. O que muda é o tamanho do catálogo e o nível de automação. Você pode cancelar quando quiser.' },
    { k: 'configuracoes', t: 'Configurações', d: 'Sua conta, sua operação e suas integrações em um lugar.' },
    { k: 'conta', t: 'Minha conta', d: 'Seus dados, sua assinatura e a segurança do acesso.' },
    { t: 'Pronto para começar', d: 'O primeiro passo é conectar o Mercado Livre em Integrações. Depois importe ou monte seu primeiro produto. Para ver este tutorial de novo, abra o painel com #tutorial no endereço.' }
  ];

  var css = '' +
    '.tr-ov{position:fixed;inset:0;z-index:9990;background:transparent;transition:background .3s}' +
    '.tr-ov.dim{background:rgba(8,8,8,.62)}' +
    '.tr-spot{position:fixed;z-index:9991;border-radius:12px;pointer-events:none;box-shadow:0 0 0 9999px rgba(8,8,8,.62),0 0 0 2px rgba(255,255,255,.9);transition:top .38s cubic-bezier(.2,.8,.2,1),left .38s cubic-bezier(.2,.8,.2,1),width .38s cubic-bezier(.2,.8,.2,1),height .38s cubic-bezier(.2,.8,.2,1),opacity .2s}' +
    '.tr-spot.off{opacity:0;box-shadow:none}' +
    '.tr-card{position:fixed;z-index:9992;box-sizing:border-box;width:min(360px,calc(100vw - 24px));padding:18px 18px 14px;border-radius:16px;background:var(--s1,#fff);color:var(--text,#0a0a0a);border:1px solid var(--line,#e5e5e3);box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:Inter,system-ui,sans-serif;transition:top .38s cubic-bezier(.2,.8,.2,1),left .38s cubic-bezier(.2,.8,.2,1)}' +
    '.tr-card.in{animation:trin .32s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes trin{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}' +
    '.tr-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:12px;font-weight:600;color:var(--t3,#737373);letter-spacing:.02em}' +
    '.tr-skip{border:0;background:none;color:var(--t2,#525252);font:600 13px Inter,system-ui,sans-serif;padding:6px 4px;cursor:pointer;border-radius:8px}' +
    '.tr-skip:hover{color:var(--text,#0a0a0a)}' +
    '.tr-card h3{margin:0 0 6px;font:600 18px/1.25 "Inter Tight",Inter,system-ui,sans-serif;color:inherit}' +
    '.tr-card p{margin:0;font-size:14.5px;line-height:1.55;color:var(--t2,#525252)}' +
    '.tr-bar{height:3px;border-radius:2px;background:var(--line,#e5e5e3);margin:14px 0 12px;overflow:hidden}' +
    '.tr-bar i{display:block;height:100%;width:0;background:var(--text,#0a0a0a);border-radius:2px;transition:width .38s cubic-bezier(.2,.8,.2,1)}' +
    '.tr-act{display:flex;gap:8px;justify-content:flex-end}' +
    '.tr-b{height:40px;padding:0 16px;border-radius:10px;border:1px solid var(--line2,#d4d4d2);background:transparent;color:var(--text,#0a0a0a);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;transition:transform .12s,background .15s}' +
    '.tr-b:active{transform:scale(.97)}' +
    '.tr-b.p{background:#0a0a0a;border-color:#0a0a0a;color:#fff}' +
    '.tr-b[hidden]{display:none}' +
    'html[data-th=dark] .tr-card{background:#171716;border-color:#2a2a29;color:#ececea}' +
    'html[data-th=dark] .tr-card p{color:#b8b8b5}' +
    'html[data-th=dark] .tr-b.p{background:#fdfdfc;border-color:#fdfdfc;color:#0a0a0a}' +
    'html[data-th=dark] .tr-b{color:#ececea;border-color:#3a3a38}' +
    '@media(max-width:899px){.tr-card{left:12px!important;right:12px;top:auto!important;bottom:calc(12px + env(safe-area-inset-bottom));width:auto}}' +
    '@media(prefers-reduced-motion:reduce){.tr-spot,.tr-card,.tr-bar i,.tr-ov{transition:none}.tr-card.in{animation:none}}';

  var root, spot, card, ov, i = 0, running = false, back = '', tm = [];

  function visible(el) { return el && el.offsetParent !== null && el.getBoundingClientRect().width > 0; }

  function targetFor(s) {
    if (!s.k) return null;
    var sel = ['.side a[href="#' + s.k + '"]', '#tabs a[href="#' + s.k + '"]'];
    for (var n = 0; n < sel.length; n++) { var e = document.querySelector(sel[n]); if (visible(e)) return e; }
    var m = document.getElementById('m');
    var h = m && (m.querySelector('.mp-top') || m.querySelector('.ph') || m.querySelector('h1'));
    return visible(h) ? h : null;
  }

  function place() {
    if (!running) return;
    var s = STEPS[i], t = targetFor(s), W = window.innerWidth, H = window.innerHeight;
    if (t) {
      t.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      var r = t.getBoundingClientRect(), p = 6;
      spot.classList.remove('off'); ov.classList.remove('dim');
      spot.style.top = (r.top - p) + 'px'; spot.style.left = (r.left - p) + 'px';
      spot.style.width = (r.width + p * 2) + 'px'; spot.style.height = (r.height + p * 2) + 'px';
    } else {
      spot.classList.add('off'); ov.classList.add('dim');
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

  function show(n) {
    i = Math.max(0, Math.min(STEPS.length - 1, n));
    var s = STEPS[i], last = i === STEPS.length - 1;
    clearT();
    if (s.k && location.hash.replace('#', '') !== s.k) location.hash = '#' + s.k;
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    card.querySelector('.tr-n').textContent = (i + 1) + ' de ' + STEPS.length;
    card.querySelector('h3').textContent = s.t;
    card.querySelector('p').textContent = s.d;
    card.querySelector('.tr-bar i').style.width = ((i + 1) / STEPS.length * 100) + '%';
    card.querySelector('.tr-prev').hidden = i === 0;
    var nx = card.querySelector('.tr-next');
    nx.textContent = i === 0 ? 'Começar tour' : last ? 'Concluir' : 'Próximo';
    card.querySelector('.tr-skip').hidden = last;
    place(); later(place, 450); later(place, 1200);
    nx.focus({ preventScroll: true });
  }

  function mark() {
    try { fetch('/api/me', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var e = d && d.account && d.account.email; if (e) localStorage.setItem('stark-tour-v1:' + e, '1'); }).catch(function () {}); } catch (e) {}
  }

  function end(done) {
    if (!running) return;
    running = false; clearT();
    document.removeEventListener('keydown', onKey); window.removeEventListener('resize', place);
    root.classList.add('out'); root.style.opacity = '0'; root.style.transition = 'opacity .2s';
    setTimeout(function () { root.remove(); }, 220);
    if (done !== false) mark();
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
      '<div class="tr-card" role="dialog" aria-modal="true" aria-label="Tutorial do painel"><div class="tr-top"><span class="tr-n"></span><button type="button" class="tr-skip">Pular tutorial</button></div>' +
      '<h3></h3><p></p><div class="tr-bar"><i></i></div><div class="tr-act"><button type="button" class="tr-b tr-prev">Voltar</button><button type="button" class="tr-b p tr-next"></button></div></div>';
    document.body.appendChild(root);
    ov = root.querySelector('.tr-ov'); spot = root.querySelector('.tr-spot'); card = root.querySelector('.tr-card');
    card.querySelector('.tr-skip').onclick = function () { end(); };
    card.querySelector('.tr-prev').onclick = function () { if (i > 0) show(i - 1); };
    card.querySelector('.tr-next').onclick = next;
    running = true;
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
