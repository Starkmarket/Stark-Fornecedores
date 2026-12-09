/* Seletor de loja (estilo workspace) acima de "Início": trocar de loja e criar novas na mesma conta. */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ini = function (n) { return (String(n || '?').trim().charAt(0) || '?').toUpperCase(); };
  var I = function (d, w) { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var CHEV = I('<path d="M6 9l6 6 6-6"/>', 1.8);
  var CHK = I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2);
  var PLUS = I('<path d="M12 5v14M5 12h14"/>', 1.8);
  var GEAR = I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>');
  var GIFT = I('<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 110-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 100-5C13 2 12 7 12 7z"/>');
  var PEN = I('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>');
  var BOLT = I('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 1.9);
  var TONES = ['oklch(.58 .18 40)', 'oklch(.55 .19 262)', 'oklch(.58 .15 155)', 'oklch(.55 .2 300)', 'oklch(.6 .19 350)', 'oklch(.6 .14 80)'];
  var tone = function (n) { var h = 0, t = String(n || ''); for (var k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) >>> 0; return TONES[h % TONES.length]; };
  var av = function (n, cls) { return '<i class="ws-av' + (cls ? ' ' + cls : '') + '" style="background:' + tone(n) + '">' + esc(ini(n)) + '</i>'; };
  var NAMES = { start: 'Start', pro: 'Pro', escala: 'Escala' }, NEXT = { start: 'Pro', pro: 'Escala' };
  var fmt = function (t) { var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); };

  function plan(me) {
    var s = me && me.subscription, o = { act: false, name: 'Prévia', pct: 0, lines: [], foot: 'Ative sua loja', btn: 'Assinar', next: null };
    if (!s || !s.active) { o.lines = ['Você está na prévia. Assine para conectar o Mercado Livre e vender.']; return o; }
    var days = (s.cycle === 'year' ? 366 : 31) * 86400000, left = (s.paid_until || 0) - Date.now(), nm = NAMES[s.plan] || String(s.plan || 'Plano');
    o.act = true; o.name = nm; o.pct = Math.max(0, Math.min(100, Math.round(left / days * 100)));
    o.lines = [(left > 0 ? 'Renova em ' : 'Venceu em ') + fmt(s.paid_until || Date.now()), 'Cobrança ' + (s.cycle === 'year' ? 'anual' : 'mensal') + ' · mesma assinatura para todas as lojas'];
    if (NEXT[s.plan]) { o.foot = 'Subir para o ' + NEXT[s.plan]; o.btn = 'Upgrade'; } else { o.foot = 'Você está no plano máximo'; o.btn = ''; }
    return o;
  }
  function cur(me) { var l = (me && me.account && me.account.stores) || []; return l.filter(function (s) { return s.active; })[0] || { name: (me && me.account && (me.account.store_name || me.account.name)) || 'Minha loja' }; }

  function html(me, x) {
    x = x || '';
    if (!me || !me.account) return '';
    var c = cur(me), st = (me.account.stores || []), p = plan(me), max = me.account.max_stores || 1, full = st.length >= max;
    var sub = esc(p.name) + ' · ' + st.length + (st.length === 1 ? ' loja' : ' lojas');
    var list = st.map(function (s) {
      return '<button type="button" class="ws-it' + (s.active ? ' on' : '') + '" data-id="' + esc(s.id) + '">' + av(s.name, 'xs') + '<span>' + esc(s.name) + '</span>' + (s.active ? CHK : '') + '</button>';
    }).join('');
    return '<div class="ws"><button type="button" class="ws-bt" id="wsb' + x + '" aria-haspopup="true" aria-expanded="false">' + av(c.name) + '<span class="ws-nm">' + esc(c.name) + '</span>' + CHEV + '</button>' +
      '<div class="ws-dd" id="wsd' + x + '" hidden><div class="ws-pn">' +
      '<div class="ws-cd">' + av(c.name, 'lg') + '<div><b>' + esc(c.name) + '</b><small>' + sub + '</small></div></div>' +
      '<div class="ws-bs"><a class="ws-bn" href="#conta">' + GEAR + 'Configurações da loja</a>' +
      '<button type="button" class="ws-bn" id="wsr' + x + '">' + PEN + 'Renomear loja</button>' +
      '<a class="ws-bn" href="#indique">' + GIFT + 'Indique e ganhe</a>' +
      '<form class="ws-nf" id="wsrf' + x + '" hidden><input maxlength="40" aria-label="Novo nome da loja" value="' + esc(c.name) + '"><button type="submit">Salvar</button><p role="alert"></p></form></div>' +
      '<div class="ws-sp"></div>' +
      '<div class="ws-pl"><div class="ws-pr"><b>Plano atual</b><span><em>' + esc(p.name) + '</em></span></div>' +
      '<div class="ws-bar"><i style="--w:' + p.pct + '%"></i></div>' +
      p.lines.map(function (l) { return '<p class="ws-bl"><u></u>' + esc(l) + '</p>'; }).join('') + '</div>' +
      '<div class="ws-sp"></div>' +
      '<div class="ws-lb">Suas lojas</div><div class="ws-ls">' + list + '</div>' +
      (full ? (NEXT[(me.subscription || {}).plan] ? '<a class="ws-fl ws-fu" href="#planos"><span>Limite de ' + max + (max === 1 ? ' loja' : ' lojas') + ' no seu plano</span><b>Ter mais lojas</b></a>' : '<div class="ws-fl">Limite de ' + max + ' lojas atingido</div>') :
        '<button type="button" class="ws-nw" id="wsn' + x + '">' + PLUS + 'Nova loja</button>' +
        '<form class="ws-nf" id="wsf' + x + '" hidden><input maxlength="40" placeholder="Nome da nova loja" autocomplete="off" aria-label="Nome da nova loja"><button type="submit">Criar</button><p role="alert"></p></form>') +
      '</div><div class="ws-ft"><span>' + BOLT + esc(p.foot) + '</span>' + (p.btn ? '<a href="#planos" class="ws-up">' + p.btn + '</a>' : '') + '</div></div></div>';
  }

  function bind(me, x) {
    x = x || '';
    var $ = function (k) { return document.getElementById(k + x); };
    document.querySelectorAll('body>#wsd' + x).forEach(function (y) { y.remove(); });
    var b = $('wsb'), d = $('wsd'); if (!b || !d) return;
    document.body.appendChild(d); /* fora do menu: não é cortado nem desloca a barra lateral */
    var close = function () { d.hidden = true; b.setAttribute('aria-expanded', 'false'); };
    var place = function () {
      var r = b.getBoundingClientRect(), w = Math.min(290, window.innerWidth - 24), coll = document.documentElement.classList.contains('sbc') && window.innerWidth >= 900;
      var left = coll ? r.right + 8 : r.left; left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
      d.style.width = w + 'px'; d.style.left = left + 'px';
      var top = coll ? r.top : r.bottom + 6; d.style.top = Math.max(12, Math.min(top, window.innerHeight - d.offsetHeight - 12)) + 'px';
    };
    b.onclick = function (e) { e.stopPropagation(); d.hidden = !d.hidden; b.setAttribute('aria-expanded', String(!d.hidden)); if (!d.hidden) place(); };
    window.onresize = function () { if (!d.hidden) place(); };
    if (!window.__wsDoc) { window.__wsDoc = 1;
      var shut = function () { document.querySelectorAll('.ws-dd').forEach(function (z) { z.hidden = true; }); document.querySelectorAll('.ws-bt').forEach(function (z) { z.setAttribute('aria-expanded', 'false'); }); };
      document.addEventListener('click', function (e) { if (!e.target.closest('.ws,.ws-dd')) shut(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); }); }
    d.querySelectorAll('.ws-it').forEach(function (el) {
      el.onclick = function () {
        if (el.classList.contains('on')) return close();
        el.classList.add('ld');
        fetch('/api/stores/switch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: el.getAttribute('data-id') }) })
          .then(function (r) { if (!r.ok) throw 0; location.hash = '#inicio'; location.reload(); }).catch(function () { el.classList.remove('ld'); });
      };
    });
    d.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
    var post = function (url, body, f, label, done) {
      var inp = f.querySelector('input'), er = f.querySelector('p'), sb = f.querySelector('button'), v = inp.value.trim(); er.textContent = '';
      if (v.length < 2) { er.textContent = 'Dê um nome para a loja'; return; }
      sb.disabled = true; sb.textContent = '…';
      fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: v }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (r) { if (!r.ok) { er.textContent = r.j.error || 'Não foi possível salvar'; sb.disabled = false; sb.textContent = label; return; } done(); })
        .catch(function () { er.textContent = 'Sem conexão. Tente de novo.'; sb.disabled = false; sb.textContent = label; });
    };
    var n = $('wsn'), f = $('wsf'), rb = $('wsr'), rf = $('wsrf');
    if (n && f) {
      n.onclick = function () { f.hidden = false; n.hidden = true; f.querySelector('input').focus(); place(); };
      f.onsubmit = function (e) { e.preventDefault(); post('/api/stores', 0, f, 'Criar', function () { location.hash = '#inicio'; location.reload(); }); };
    }
    if (rb && rf) {
      rb.onclick = function () { rf.hidden = !rf.hidden; if (!rf.hidden) { var q = rf.querySelector('input'); q.focus(); q.select(); } place(); };
      rf.onsubmit = function (e) { e.preventDefault(); post('/api/stores/rename', 0, rf, 'Salvar', function () { location.reload(); }); };
    }
  }
  window.starkStores = { html: html, bind: bind };
})();
