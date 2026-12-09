/* Seletor de loja (estilo workspace) acima de "Início": trocar de loja e criar novas na mesma conta. */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ini = function (n) { return (String(n || '?').trim().charAt(0) || '?').toUpperCase(); };
  var CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9l4-4 4 4M8 15l4 4 4-4"/></svg>';
  var CHK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var GEAR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>';

  function cur(me) { var l = (me && me.account && me.account.stores) || []; return l.filter(function (s) { return s.active; })[0] || { name: (me && me.account && (me.account.store_name || me.account.name)) || 'Minha loja' }; }

  function html(me, x) {
    x = x || '';
    if (!me || !me.account) return '';
    var c = cur(me), st = (me.account.stores || []), plan = me.subscription && me.subscription.active ? (me.subscription.plan || 'Plano ativo') : 'Prévia';
    var list = st.map(function (s) {
      return '<button type="button" class="ws-it' + (s.active ? ' on' : '') + '" data-id="' + esc(s.id) + '"><i class="ws-av">' + esc(ini(s.name)) + '</i><span>' + esc(s.name) + '</span>' + (s.active ? CHK : '') + '</button>';
    }).join('');
    var full = st.length >= (me.account.max_stores || 5);
    return '<div class="ws"><button type="button" class="ws-bt" id="wsb'+x+'" aria-haspopup="true" aria-expanded="false"><i class="ws-av">' + esc(ini(c.name)) + '</i><span class="ws-nm">' + esc(c.name) + '</span>' + CHEV + '</button>' +
      '<div class="ws-dd" id="wsd'+x+'" hidden><div class="ws-cd"><i class="ws-av lg">' + esc(ini(c.name)) + '</i><div><b>' + esc(c.name) + '</b><small>' + esc(String(plan).replace(/^./, function (x) { return x.toUpperCase(); })) + '</small></div></div>' +
      '<a class="ws-ac" href="#conta">' + GEAR + 'Configurações da loja</a>' +
      '<div class="ws-lb">Suas lojas</div><div class="ws-ls">' + list + '</div>' +
      (full ? '<div class="ws-fl">Limite de ' + (me.account.max_stores || 5) + ' lojas atingido</div>' :
        '<button type="button" class="ws-ac" id="wsn'+x+'">' + PLUS + 'Nova loja</button>' +
        '<form class="ws-nf" id="wsf'+x+'" hidden><input id="wsi'+x+'" maxlength="40" placeholder="Nome da nova loja" autocomplete="off" aria-label="Nome da nova loja"><button type="submit">Criar</button><p id="wse'+x+'" role="alert"></p></form>') +
      '</div></div>';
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
    d.querySelectorAll('a.ws-ac').forEach(function (a) { a.addEventListener('click', close); });
    var n = $('wsn'), f = $('wsf'), i = $('wsi'), er = $('wse');
    if (n && f) {
      n.onclick = function () { f.hidden = false; n.hidden = true; i.focus(); place(); };
      f.onsubmit = function (e) {
        e.preventDefault(); er.textContent = ''; var v = i.value.trim(); if (v.length < 2) { er.textContent = 'Dê um nome para a loja'; return; }
        var sb = f.querySelector('button'); sb.disabled = true; sb.textContent = 'Criando…';
        fetch('/api/stores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: v }) })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
          .then(function (x) { if (!x.ok) { er.textContent = x.j.error || 'Não foi possível criar'; sb.disabled = false; sb.textContent = 'Criar'; return; } location.hash = '#inicio'; location.reload(); })
          .catch(function () { er.textContent = 'Sem conexão. Tente de novo.'; sb.disabled = false; sb.textContent = 'Criar'; });
      };
    }
  }
  window.starkStores = { html: html, bind: bind };
})();
