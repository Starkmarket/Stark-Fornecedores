(function () {
  'use strict';
  var app = document.getElementById('app'), csrf = '', PLANS = [], BADGE = 0;
  var I = function (d) { return '<svg viewBox="0 0 24 24">' + d + '</svg>'; };
  var ICON = {
    home: I('<path d="M3 11l9-8 9 8M5 10v10h14V10"/>'),
    users: I('<path d="M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 11a4 4 0 100-8 4 4 0 000 8zM22 20v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>'),
    card: I('<path d="M2 6h20v12H2zM2 10h20M6 15h4"/>'),
    cash: I('<path d="M3 7h18v10H3zM12 14a2 2 0 100-4 2 2 0 000 4zM6 10v.01M18 14v.01"/>'),
    ml: I('<path d="M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>'),
    mega: I('<path d="M3 11v2a1 1 0 001 1h3l6 4V6L7 10H4a1 1 0 00-1 1zM17 8a5 5 0 010 8"/>'),
    sys: I('<path d="M4 6h16M4 12h16M4 18h16M8 6v.01M8 12v.01M8 18v.01"/>'),
    lock: I('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>'),
    log: I('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
    more: I('<path d="M5 12h.01M12 12h.01M19 12h.01"/>')
  };
  var GROUPS = [
    ['Geral', [['visao', 'Visão geral', 'home']]],
    ['Clientes', [['usuarios', 'Usuários', 'users'], ['assinaturas', 'Assinaturas', 'card'], ['saques', 'Saques', 'cash'], ['servicos', 'Serviços', 'card'], ['ml', 'Integrações', 'ml']]],
    ['Plataforma', [['plataforma', 'Controles', 'mega'], ['sistema', 'Sistema', 'sys']]],
    ['Segurança', [['seguranca', 'Acesso', 'lock'], ['auditoria', 'Auditoria', 'log']]]
  ];
  var NAV = [].concat.apply([], GROUPS.map(function (g) { return g[1]; }));
  var BOTTOM = ['visao', 'usuarios', 'assinaturas', 'saques'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function brl(c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function dt(t) { return t ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; }
  function d(t) { return t ? new Date(t).toLocaleDateString('pt-BR') : '—'; }
  function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200); }
  var PN = function (id) { var p = PLANS.filter(function (x) { return x.id === id; })[0]; return p ? p.name : (id || '—'); };
  var fail = function (mn, t) { return function (e) { if (e.message !== 'sessão') mn.innerHTML = head(t) + '<div class="err">' + esc(e.message) + '</div>'; }; };

  function api(path, body, method) {
    var o = { method: method || (body ? 'POST' : 'GET'), credentials: 'same-origin', headers: {} };
    if (o.method !== 'GET') { o.headers['content-type'] = 'application/json'; o.headers['x-csrf-token'] = csrf; o.body = JSON.stringify(body || {}); }
    return fetch('/api/stk' + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 404 && path !== '/login') { loginView('Sessão encerrada. Entre novamente.'); throw new Error('sessão'); }
        if (!r.ok) throw new Error(j.error || 'Erro ' + r.status);
        return j;
      });
    });
  }

  /* ---------- login ---------- */
  function loginView(msg) {
    csrf = '';
    app.innerHTML = '<div class="lg"><form class="lg-c" autocomplete="off"><img src="/painel/stark-mark.png" alt="Stark"><h1>Acesso restrito</h1><p>Área administrativa da Stark.</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '<label>E-mail<input class="f" name="email" type="email" autocomplete="username" required></label>' +
      '<label>Senha<input class="f" name="password" type="password" autocomplete="current-password" required></label>' +
      '<label>Código do autenticador<input class="f mono" name="code" inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7" autocomplete="one-time-code" placeholder="000000" required></label>' +
      '<button class="btn full" type="submit">Entrar</button></form></div>';
    var f = app.querySelector('form'); f.elements.email.focus();
    f.onsubmit = function (e) {
      e.preventDefault(); var b = f.querySelector('button'); b.disabled = true; b.textContent = 'Verificando...';
      fetch('/api/stk/login', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: f.elements.email.value, password: f.elements.password.value, code: f.elements.code.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Erro ' + r.status); return j; }); })
        .then(function (j) { csrf = j.csrf; return boot(); })
        .catch(function (er) { loginView(er.message); });
    };
  }

  /* ---------- estrutura ---------- */
  function badge(id) { return id === 'saques' && BADGE ? '<span class="bd">' + BADGE + '</span>' : ''; }
  function shell() {
    var h = location.hash.slice(1) || 'visao'; if (!NAV.some(function (n) { return n[0] === h; })) h = 'visao';
    var side = GROUPS.map(function (g) {
      return (g[0] === 'Geral' ? '' : '<div class="grp">' + g[0] + '</div>') + g[1].map(function (n) { return '<a class="nv ' + (n[0] === h ? 'on' : '') + '" href="#' + n[0] + '">' + ICON[n[2]] + esc(n[1]) + badge(n[0]) + '</a>'; }).join('');
    }).join('');
    var inBottom = BOTTOM.indexOf(h) >= 0;
    var bot = BOTTOM.map(function (id) { var n = NAV.filter(function (x) { return x[0] === id; })[0]; return '<a class="' + (id === h ? 'on' : '') + '" href="#' + id + '">' + ICON[n[2]] + '<span>' + esc(n[1] === 'Visão geral' ? 'Início' : n[1]) + '</span>' + badge(id) + '</a>'; }).join('') +
      '<button type="button" id="mo" class="' + (inBottom ? '' : 'on') + '">' + ICON.more + '<span>Mais</span></button>';
    app.innerHTML = '<div class="sh"><aside class="side"><img src="/painel/stark-mark.png" alt="Stark"><div class="tag">Gestão</div>' + side + '<div class="sp"></div><button class="btn ghost sm" id="out" type="button">Sair</button></aside><main class="mn" id="mn"></main></div><nav class="mtabs">' + bot + '</nav>';
    app.querySelector('#out').onclick = function () { api('/logout', {}).then(function () { loginView(); }).catch(function () {}); };
    app.querySelector('#mo').onclick = function () {
      var rest = NAV.filter(function (n) { return BOTTOM.indexOf(n[0]) < 0; });
      var m = modal('<div class="md-h"><h2>Mais áreas</h2><button class="x" type="button" aria-label="Fechar">×</button></div><div class="more">' + rest.map(function (n) { return '<a href="#' + n[0] + '">' + ICON[n[2]] + esc(n[1]) + '</a>'; }).join('') + '</div><div class="sec"><button class="btn ghost full" id="out2" type="button">Sair</button></div>');
      m.el.querySelectorAll('.more a').forEach(function (a) { a.onclick = m.close; });
      m.el.querySelector('#out2').onclick = function () { m.close(); api('/logout', {}).then(function () { loginView(); }).catch(function () {}); };
    };
    return { view: h, mn: app.querySelector('#mn') };
  }
  function head(t, sub, extra) { return '<div class="hd"><div><h1>' + esc(t) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (extra || '') + '</div>'; }
  function modal(html, wide) {
    var o = document.createElement('div'); o.className = 'ov'; o.innerHTML = '<div class="md' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(o);
    var close = function () { o.remove(); document.removeEventListener('keydown', esck); };
    var esck = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esck);
    o.addEventListener('mousedown', function (e) { if (e.target === o) close(); });
    var x = o.querySelector('.x'); if (x) x.onclick = close;
    return { el: o, close: close };
  }
  function confirmBox(title, text, label, danger, run) {
    var m = modal('<div class="md-h"><h2>' + esc(title) + '</h2><button class="x" type="button" aria-label="Fechar">×</button></div><p>' + esc(text) + '</p><div class="acts"><button class="btn ' + (danger ? 'danger' : '') + '" id="go" type="button">' + esc(label) + '</button><button class="btn ghost" id="no" type="button">Cancelar</button></div>');
    m.el.querySelector('#no').onclick = m.close;
    m.el.querySelector('#go').onclick = function () { var b = this; b.disabled = true; run().then(m.close).catch(function (e) { toast(e.message); b.disabled = false; }); };
  }
  function pager(box, r, per, onPage, noun) {
    var pages = Math.max(1, Math.ceil(r.total / per));
    box.innerHTML = '<span>' + r.total + ' ' + noun + ' · página ' + (r.page + 1) + ' de ' + pages + '</span><span class="row"><button class="btn ghost sm" data-pv' + (r.page ? '' : ' disabled') + '>Anterior</button><button class="btn ghost sm" data-nx' + (r.page + 1 < pages ? '' : ' disabled') + '>Próxima</button></span>';
    box.querySelector('[data-pv]').onclick = function () { onPage(r.page - 1); }; box.querySelector('[data-nx]').onclick = function () { onPage(r.page + 1); };
  }
  function refreshBadge() { return api('/stats').then(function (s) { var n = s.withdrawals.count; if (n !== BADGE) { BADGE = n; } return s; }); }

  /* ---------- visão geral ---------- */
  function chartSvg(series) {
    var W = 600, H = 140, pad = 4, max = Math.max(3, Math.max.apply(null, series.map(function (x) { return x.n; }))), bw = (W - 8) / series.length, out = '';
    [0.5, 1].forEach(function (f) { var y = H - pad - (H - pad - 8) * f; out += '<line class="gl" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/>'; });
    series.forEach(function (x, i) {
      var h = Math.max(2, (H - pad - 8) * x.n / max), y = H - pad - h;
      out += '<rect class="' + (x.n ? 'b' : 'b0') + '" x="' + (4 + i * bw + 1.5).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw - 3).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + new Date(x.d).toLocaleDateString('pt-BR') + ': ' + x.n + '</title></rect>';
    });
    var fd = function (i) { return new Date(series[i].d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Cadastros por dia nos últimos 30 dias">' + out + '</svg><div class="axl"><span>' + fd(0) + '</span><span>' + fd(14) + '</span><span>' + fd(29) + '</span></div>';
  }
  var AL = { login: 'Entrou', login_failed: 'Login falhou', logout: 'Saiu', ban: 'Baniu usuário', unban: 'Desbaniu usuário', plan: 'Alterou plano', extend: 'Estendeu acesso', note: 'Anotação', profile: 'Editou dados', reset_password: 'Redefiniu senha', delete_user: 'Excluiu usuário', export_users: 'Exportou usuários', maintenance: 'Modo manutenção', announce: 'Comunicado', signups: 'Cadastros', withdrawal_pay: 'Saque pago', withdrawal_reject: 'Saque recusado', ml_disconnect: 'Desconectou Mercado Livre', revoke_all_sessions: 'Encerrou todas as sessões', revoke_session: 'Encerrou uma sessão' };
  function vVisao(mn) {
    mn.innerHTML = head('Visão geral', 'Resumo da plataforma agora.') + '<div class="empty">Carregando...</div>';
    refreshBadge().then(function (s) {
      var k = function (l, v, e) { return '<div class="kc"><small>' + l + '</small><b>' + v + '</b>' + (e ? '<em>' + e + '</em>' : '') + '</div>'; };
      var bars = PLANS.map(function (p) { var n = s.byPlan[p.id] || 0; return '<div class="bar"><span>' + esc(p.name) + '</span><i><b></b></i><span class="mono">' + n + '</span></div>'; }).join('');
      var li = function (arr, f) { return arr.length ? '<ul class="li">' + arr.map(f).join('') + '</ul>' : '<div class="empty">Nada por aqui.</div>'; };
      var tags = (s.maintenance ? '<span class="chip warn">Manutenção ligada</span> ' : '') + (s.signups_open ? '' : '<span class="chip warn">Cadastros fechados</span>');
      mn.innerHTML = head('Visão geral', 'Resumo da plataforma agora.', tags) +
        '<div class="kp">' + k('Receita mensal (MRR)', brl(s.mrr_cents), 'estimada pelas assinaturas ativas') + k('Assinaturas ativas', s.active) + k('Usuários', s.total, s.d7 + ' novos em 7 dias · ' + s.d30 + ' em 30') + k('Aguardando pagamento', s.pending) + k('Vencidas ou canceladas', s.inactive) + k('Banidos', s.banned) + k('Mercado Livre conectado', s.ml) + k('Shopee conectada', s.shopee) + k('Entram com Google', s.google) + k('Com apps conectados', s.apps) + k('Produtos no catálogo', s.products, s.published + ' publicados · ' + s.external + ' de outras lojas') + k('Saques pendentes', s.withdrawals.count, brl(s.withdrawals.cents)) + '</div>' +
        '<div class="card"><h2>Cadastros por dia</h2><p class="sub">Últimos 30 dias</p>' + chartSvg(s.series) + '</div>' +
        '<div class="g2 sec2"><div class="card"><h2>Assinaturas ativas por plano</h2><p class="sub">Quantidade e receita mensal</p><div class="bars" id="bars">' + bars + '</div></div>' +
        '<div class="card"><h2>Vencendo em 7 dias</h2><p class="sub">Acesso termina em breve</p>' + li(s.expiring, function (u) { return '<li><div class="cl" data-u="' + esc(u.id) + '"><b>' + esc(u.name) + '</b><small>' + esc(PN(u.plan)) + ' · ' + esc(u.email) + '</small></div><span class="chip ' + (u.paid_until < Date.now() ? 'bad' : 'warn') + '">' + d(u.paid_until) + '</span></li>'; }) + '</div></div>' +
        '<div class="g2"><div class="card"><h2>Cadastros recentes</h2><p class="sub">Últimos usuários</p>' + li(s.recent, function (u) { return '<li><div class="cl" data-u="' + esc(u.id) + '"><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></div><small class="mono">' + d(u.created_at) + '</small></li>'; }) + '</div>' +
        '<div class="card"><h2>Últimas ações no admin</h2><p class="sub">Registradas na auditoria</p>' + li(s.actions, function (a) { return '<li><div><b>' + esc(AL[a.action] || a.action) + '</b></div><small class="mono">' + dt(a.at) + '</small></li>'; }) + '</div></div>';
      var bs = mn.querySelectorAll('#bars .bar i b'), max = Math.max(1, s.active); PLANS.forEach(function (p, i) { bs[i].style.width = Math.round((s.byPlan[p.id] || 0) / max * 100) + '%'; });
      mn.onclick = function (e) { var c = e.target.closest('[data-u]'); if (c) userModal(c.dataset.u, function () {}); };
      shellBadge();
    }).catch(fail(mn, 'Visão geral'));
  }
  function shellBadge() { document.querySelectorAll('.nv[href="#saques"] .bd,.mtabs a[href="#saques"] .bd').forEach(function (b) { b.remove(); }); if (!BADGE) return; var a = document.querySelector('.nv[href="#saques"]'), b = document.querySelector('.mtabs a[href="#saques"]'); if (a) a.insertAdjacentHTML('beforeend', '<span class="bd">' + BADGE + '</span>'); if (b) b.insertAdjacentHTML('beforeend', '<span class="bd">' + BADGE + '</span>'); }

  /* ---------- usuários ---------- */
  var US = { q: '', f: 'all', page: 0 };
  function statusChip(u) {
    if (u.banned) return '<span class="chip bad">Banido</span>';
    if (u.active) return '<span class="chip ok">Ativo</span>';
    if (u.status === 'pending') return '<span class="chip warn">Aguardando</span>';
    if (u.status) return '<span class="chip">' + (u.status === 'canceled' ? 'Cancelado' : 'Vencido') + '</span>';
    return '<span class="chip">Sem plano</span>';
  }
  function vUsuarios(mn) {
    mn.innerHTML = head('Usuários', 'Busque, veja detalhes, mude o plano, edite dados ou bana uma conta.', '<a class="btn ghost sm" href="/api/stk/users/export.csv">Exportar CSV</a>') +
      '<div class="tb"><input class="f" id="q" type="search" placeholder="Buscar por nome, e-mail ou telefone" value="' + esc(US.q) + '"><select class="f" id="fl">' +
      [['all', 'Todos'], ['active', 'Com plano ativo'], ['pending', 'Aguardando pagamento'], ['expired', 'Vencidos ou cancelados'], ['nosub', 'Sem assinatura'], ['banned', 'Banidos']].map(function (o) { return '<option value="' + o[0] + '"' + (US.f === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="tw"><div class="scr"><table><thead><tr><th>Usuário</th><th>Plano</th><th>Status</th><th>Válido até</th><th>Cadastro</th></tr></thead><tbody id="tb"><tr><td colspan="5" class="empty">Carregando...</td></tr></tbody></table></div><div class="pg" id="pg"></div></div>';
    var t; mn.querySelector('#q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { US.q = v; US.page = 0; load(); }, 350); };
    mn.querySelector('#fl').onchange = function () { US.f = this.value; US.page = 0; load(); };
    function load() {
      api('/users?q=' + encodeURIComponent(US.q) + '&f=' + US.f + '&page=' + US.page).then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        tb.innerHTML = r.items.length ? r.items.map(function (u) { return '<tr class="cl" data-id="' + esc(u.id) + '"><td><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></td><td>' + (u.plan ? esc(PN(u.plan)) + (u.cycle === 'year' ? ' <small>anual</small>' : '') : '—') + '</td><td>' + statusChip(u) + '</td><td class="mono">' + d(u.paid_until) + '</td><td class="mono">' + d(u.created_at) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Nenhum usuário encontrado.</td></tr>';
        pager(mn.querySelector('#pg'), r, 25, function (p) { US.page = p; load(); }, r.total === 1 ? 'usuário' : 'usuários');
      }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
    }
    mn.querySelector('#tb').onclick = function (e) { var tr = e.target.closest('tr[data-id]'); if (tr) userModal(tr.dataset.id, load); };
    load();
  }
  function userModal(id, refresh, tab) {
    var m = modal('<div class="empty">Carregando...</div>', true), cur = tab || 'resumo';
    function draw() {
      api('/users/' + id).then(function (u) {
        var a = u.account, s = u.subscription, act = function (p, body, msg) { return api('/users/' + id + p, body).then(function (r) { toast(msg); draw(); refresh(); return r; }); };
        var T = [['resumo', 'Resumo'], ['plano', 'Plano'], ['dados', 'Dados'], ['acoes', 'Segurança']];
        var pane = {};
        pane.resumo = '<dl class="kv"><dt>Plano</dt><dd>' + (s ? esc(PN(s.plan)) + (s.cycle === 'year' ? ' (anual)' : '') + ' · ' + (s.active ? '<span class="chip ok">Ativo</span>' : '<span class="chip">' + esc(s.status) + '</span>') + ' · origem: ' + esc(s.method) : 'Sem assinatura') + '</dd>' +
          '<dt>Válido até</dt><dd>' + (s ? d(s.paid_until) : '—') + '</dd><dt>Telefone</dt><dd>' + esc(a.phone) + '</dd><dt>CPF</dt><dd>' + esc(a.document) + '</dd><dt>Nicho</dt><dd>' + esc(a.niche || '—') + '</dd>' +
          '<dt>Mercado Livre</dt><dd>' + esc(u.ml || 'não conectado') + '</dd><dt>Shopee</dt><dd>' + esc(u.shopee || 'não conectada') + '</dd><dt>Login Google</dt><dd>' + (u.google ? 'conectado' : 'não conectado') + '</dd><dt>Apps</dt><dd>' + (u.apps && u.apps.length ? esc(u.apps.join(', ')) : '—') + '</dd><dt>Produtos</dt><dd>' + u.products + ' <span class="muted">(' + u.published + ' publicados · ' + u.external + ' de outras lojas)</span></dd><dt>Indicações</dt><dd>' + u.referrals + '</dd><dt>Cadastro</dt><dd>' + dt(a.created_at) + '</dd></dl>' +
          '<form id="nf"><label>Anotação interna <span class="muted">(só você vê)</span><textarea class="f" name="note" maxlength="1000" placeholder="Ex.: pediu reembolso, cliente VIP, combinado desconto">' + esc(u.note) + '</textarea></label><button class="btn sm" type="submit">Salvar anotação</button></form>' +
          (u.log.length ? '<div class="sec"><h2>Histórico de ações</h2><ul class="lgs">' + u.log.map(function (l) { return '<li><b>' + esc(AL[l.action] || l.action) + '</b> · ' + dt(l.at) + '</li>'; }).join('') + '</ul></div>' : '');
        pane.plano = '<h2>Alterar plano</h2><p class="muted">Define o plano e libera o acesso até a data escolhida, sem cobrança.</p><form id="pf"><div class="row"><label>Plano<select class="f" name="plan">' + PLANS.map(function (p) { return '<option value="' + p.id + '"' + (s && s.plan === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '<option value="none">Remover plano (cancelar)</option></select></label><label>Ciclo<select class="f" name="cycle"><option value="month">Mensal</option><option value="year"' + (s && s.cycle === 'year' ? ' selected' : '') + '>Anual</option></select></label><label>Dias de acesso<input class="f mono" name="days" type="number" min="1" max="3660" value="31"></label></div><button class="btn" type="submit">Salvar plano</button></form>' +
          '<div class="sec"><h2>Dar dias extras</h2><p class="muted">Soma dias ao fim do acesso atual (cortesia, compensação).</p><form id="ef"><div class="row"><label>Dias<input class="f mono" name="days" type="number" min="1" max="3660" value="7"></label></div><button class="btn ghost" type="submit"' + (s ? '' : ' disabled') + '>Adicionar dias</button></form></div>';
        pane.dados = '<h2>Editar dados</h2><p class="muted">E-mail e CPF não podem ser alterados por aqui.</p><form id="df"><label>Nome<input class="f" name="name" maxlength="120" required value="' + esc(a.name) + '"></label><div class="row"><label>Telefone<input class="f mono" name="phone" inputmode="numeric" maxlength="20" required value="' + esc(a.phone) + '"></label><label>Nicho<input class="f" name="niche" maxlength="80" value="' + esc(a.niche || '') + '"></label></div><button class="btn" type="submit">Salvar dados</button></form>';
        pane.acoes = (a.banned ? '<h2>Conta banida</h2><p class="muted">Banida em ' + dt(a.banned_at) + '. Motivo: ' + esc(a.ban_reason || '—') + '</p><div class="acts"><button class="btn" id="ub" type="button">Desbanir usuário</button></div>' :
          '<h2>Banir conta</h2><p class="muted">O usuário perde o acesso na hora. A assinatura não é cancelada.</p><form id="bf"><label>Motivo<input class="f" name="reason" maxlength="200" required placeholder="Ex.: fraude, chargeback, abuso"></label><button class="btn danger" type="submit">Banir usuário</button></form>') +
          '<div class="sec"><h2>Senha temporária</h2><p class="muted">Cria uma senha nova e mostra uma vez para você enviar ao cliente. A senha antiga deixa de funcionar.</p><div class="acts"><button class="btn ghost" id="rp" type="button">Gerar senha temporária</button></div></div>' +
          '<div class="danger-z"><h2>Excluir conta</h2><p class="muted">Apaga a conta e todos os dados dela. Não tem volta.</p><div class="acts"><button class="btn danger" id="dl" type="button">Excluir conta</button></div></div>';
        m.el.querySelector('.md').innerHTML = '<div class="md-h"><div><h2>' + esc(a.name) + (a.banned ? ' <span class="chip bad">Banido</span>' : '') + '</h2><span class="muted">' + esc(a.email) + '</span></div><button class="x" type="button" aria-label="Fechar">×</button></div>' +
          '<div class="tbs">' + T.map(function (x) { return '<button type="button" data-t="' + x[0] + '" class="' + (x[0] === cur ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' + pane[cur];
        m.el.querySelector('.x').onclick = m.close;
        m.el.querySelectorAll('.tbs button').forEach(function (b) { b.onclick = function () { cur = b.dataset.t; draw(); }; });
        var q = function (s2) { return m.el.querySelector(s2); };
        if (q('#nf')) q('#nf').onsubmit = function (e) { e.preventDefault(); act('/note', { note: this.elements.note.value }, 'Anotação salva'); };
        if (q('#pf')) q('#pf').onsubmit = function (e) { e.preventDefault(); var f = this.elements, none = f.plan.value === 'none';
          confirmBox(none ? 'Remover plano?' : 'Confirmar alteração de plano?', none ? 'O acesso do usuário é encerrado agora.' : 'Plano ' + PN(f.plan.value) + ', ' + (f.cycle.value === 'year' ? 'anual' : 'mensal') + ', com ' + f.days.value + ' dias de acesso a partir de hoje.', 'Confirmar', none, function () { return act('/plan', { plan: f.plan.value, cycle: f.cycle.value, days: Number(f.days.value) }, 'Plano atualizado'); }); };
        if (q('#ef')) q('#ef').onsubmit = function (e) { e.preventDefault(); var n = Number(this.elements.days.value);
          confirmBox('Adicionar ' + n + ' dias?', 'O acesso de ' + a.name + ' passa a terminar ' + n + ' dias depois da data atual.', 'Adicionar', false, function () { return act('/extend', { days: n }, 'Dias adicionados'); }); };
        if (q('#df')) q('#df').onsubmit = function (e) { e.preventDefault(); var f = this.elements; act('/profile', { name: f.name.value, phone: f.phone.value, niche: f.niche.value }, 'Dados salvos').catch(function (er) { toast(er.message); }); };
        if (q('#bf')) q('#bf').onsubmit = function (e) { e.preventDefault(); var r = this.elements.reason.value;
          confirmBox('Banir ' + a.name + '?', 'A conta perde o acesso imediatamente. Você pode desbanir depois.', 'Banir', true, function () { return act('/ban', { reason: r }, 'Usuário banido'); }); };
        if (q('#ub')) q('#ub').onclick = function () { confirmBox('Desbanir ' + a.name + '?', 'A conta volta a ter acesso.', 'Desbanir', false, function () { return act('/unban', {}, 'Usuário desbanido'); }); };
        if (q('#rp')) q('#rp').onclick = function () { confirmBox('Gerar senha temporária?', 'A senha atual de ' + a.name + ' para de funcionar agora.', 'Gerar', true, function () { return api('/users/' + id + '/reset-password', {}).then(function (r) {
          var pm = modal('<div class="md-h"><h2>Senha temporária</h2><button class="x" type="button" aria-label="Fechar">×</button></div><p>Envie esta senha ao cliente e peça para trocar depois de entrar. Ela só aparece agora.</p><div class="pw">' + esc(r.password) + '</div><div class="acts"><button class="btn" id="cp" type="button">Copiar</button><button class="btn ghost" id="ok" type="button">Fechar</button></div>');
          pm.el.querySelector('#ok').onclick = pm.close;
          pm.el.querySelector('#cp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(r.password) : Promise.reject()).then(function () { toast('Copiado'); }, function () { toast('Selecione e copie manualmente'); }); };
          draw(); }); }); };
        if (q('#dl')) q('#dl').onclick = function () {
          var dm = modal('<div class="md-h"><h2>Excluir conta?</h2><button class="x" type="button" aria-label="Fechar">×</button></div><p>Isso apaga <b>' + esc(a.name) + '</b>, a assinatura, as conexões e os produtos. Não dá para desfazer. Digite o e-mail da conta para confirmar.</p><form id="xf"><label><input class="f" name="c" autocomplete="off" placeholder="' + esc(a.email) + '"></label><div class="acts"><button class="btn danger" type="submit">Excluir para sempre</button><button class="btn ghost" id="no" type="button">Cancelar</button></div></form>');
          dm.el.querySelector('#no').onclick = dm.close;
          dm.el.querySelector('#xf').onsubmit = function (e) { e.preventDefault(); var b = this.querySelector('.danger'); b.disabled = true; api('/users/' + id + '/delete', { confirm: this.elements.c.value }).then(function () { toast('Conta excluída'); dm.close(); m.close(); refresh(); }).catch(function (er) { toast(er.message); b.disabled = false; }); };
        };
      }).catch(function (e) { m.el.querySelector('.md').innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
    }
    draw();
  }

  /* ---------- assinaturas ---------- */
  var SB = { f: 'active', page: 0 };
  function vAssinaturas(mn) {
    mn.innerHTML = head('Assinaturas', 'Quem paga, até quando e por qual meio.') +
      '<div class="tb"><select class="f" id="fl">' + [['active', 'Ativas'], ['expiring', 'Vencendo em 7 dias'], ['pending', 'Aguardando pagamento'], ['expired', 'Vencidas ou canceladas'], ['all', 'Todas']].map(function (o) { return '<option value="' + o[0] + '"' + (SB.f === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="tw"><div class="scr"><table><thead><tr><th>Cliente</th><th>Plano</th><th>Origem</th><th>Status</th><th>Válido até</th><th></th></tr></thead><tbody id="tb"><tr><td colspan="6" class="empty">Carregando...</td></tr></tbody></table></div><div class="pg" id="pg"></div></div>';
    mn.querySelector('#fl').onchange = function () { SB.f = this.value; SB.page = 0; load(); };
    var M = { pix: 'Pix', card: 'Cartão', admin: 'Manual (admin)' };
    function load() {
      api('/subscriptions?f=' + SB.f + '&page=' + SB.page).then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        tb.innerHTML = r.items.length ? r.items.map(function (u) { return '<tr class="cl" data-id="' + esc(u.id) + '"><td><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></td><td>' + esc(PN(u.plan)) + (u.cycle === 'year' ? ' <small>anual</small>' : '') + '</td><td>' + esc(M[u.method] || u.method) + '</td><td>' + (u.active ? '<span class="chip ok">Ativo</span>' : u.status === 'pending' ? '<span class="chip warn">Aguardando</span>' : '<span class="chip">' + (u.status === 'canceled' ? 'Cancelado' : 'Vencido') + '</span>') + '</td><td class="mono">' + d(u.paid_until) + '</td><td><button class="btn ghost sm" data-x="' + esc(u.id) + '" data-n="' + esc(u.name) + '">+7 dias</button></td></tr>'; }).join('') : '<tr><td colspan="6" class="empty">Nenhuma assinatura neste filtro.</td></tr>';
        pager(mn.querySelector('#pg'), r, 25, function (p) { SB.page = p; load(); }, r.total === 1 ? 'assinatura' : 'assinaturas');
      }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
    }
    mn.querySelector('#tb').onclick = function (e) {
      var x = e.target.closest('[data-x]');
      if (x) { e.stopPropagation(); return confirmBox('Adicionar 7 dias?', 'O acesso de ' + x.dataset.n + ' passa a terminar 7 dias depois da data atual.', 'Adicionar', false, function () { return api('/users/' + x.dataset.x + '/extend', { days: 7 }).then(function () { toast('7 dias adicionados'); load(); }); }); }
      var tr = e.target.closest('tr[data-id]'); if (tr) userModal(tr.dataset.id, load, 'plano');
    };
    load();
  }

  /* ---------- saques ---------- */
  function vSaques(mn) {
    mn.innerHTML = head('Saques de indicação', 'Pedidos de saque das comissões de indicação.') + '<div class="tw"><div class="scr"><table><thead><tr><th>Quem</th><th>Valor</th><th>Chave Pix</th><th>Status</th><th></th></tr></thead><tbody id="tb"><tr><td colspan="5" class="empty">Carregando...</td></tr></tbody></table></div></div>';
    function load() {
      api('/withdrawals').then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        var L = { requested: ['Pendente', 'warn'], paid: ['Pago', 'ok'], rejected: ['Recusado', 'bad'] };
        BADGE = r.items.filter(function (w) { return w.status === 'requested'; }).length; shellBadge();
        tb.innerHTML = r.items.length ? r.items.map(function (w) { var st = L[w.status] || [w.status, '']; return '<tr><td><b>' + esc(w.name || '—') + '</b><small>' + esc(w.email || '') + '</small></td><td class="mono">' + brl(w.amount_cents) + '</td><td class="mono">' + esc(w.pix_key) + '</td><td><span class="chip ' + st[1] + '">' + st[0] + '</span><small>' + dt(w.paid_at || w.created_at) + '</small></td><td>' + (w.status === 'requested' ? '<span class="row"><button class="btn sm" data-p="' + esc(w.id) + '" data-v="' + w.amount_cents + '">Marcar pago</button><button class="btn ghost sm" data-r="' + esc(w.id) + '">Recusar</button></span>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Nenhum pedido de saque.</td></tr>';
      }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
    }
    mn.onclick = function (e) {
      var p = e.target.closest('[data-p]'), r = e.target.closest('[data-r]');
      if (p) confirmBox('Marcar como pago?', 'Confirme só depois de enviar ' + brl(Number(p.dataset.v)) + ' por Pix. A Stark não envia o Pix automaticamente.', 'Marcar pago', false, function () { return api('/withdrawals/' + p.dataset.p + '/pay', {}).then(function () { toast('Saque marcado como pago'); load(); }); });
      if (r) confirmBox('Recusar saque?', 'As comissões voltam para o saldo do usuário.', 'Recusar', true, function () { return api('/withdrawals/' + r.dataset.r + '/reject', {}).then(function () { toast('Saque recusado'); load(); }); });
    };
    load();
  }

  /* ---------- serviços ---------- */
  function vServicos(mn) {
    var SN = { setup: 'Configuração completa', winners: 'Lista de produtos vencedores', consult: 'Consultoria de 30 min' };
    mn.innerHTML = head('Serviços', 'Serviços avulsos pagos pelos clientes. Marque como entregue ao concluir.') + '<div class="tw"><div class="scr"><table><thead><tr><th>Cliente</th><th>Serviço</th><th>Contato e recado</th><th>Status</th><th></th></tr></thead><tbody id="tb"><tr><td colspan="5" class="empty">Carregando...</td></tr></tbody></table></div></div>';
    function load() {
      api('/services').then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        tb.innerHTML = r.items.length ? r.items.map(function (w) { var dn = w.status === 'delivered'; return '<tr><td><b>' + esc(w.name || '—') + '</b><small>' + esc(w.email || '') + '</small><small>' + esc(w.phone || '') + '</small></td><td>' + esc(String(w.service).split(',').map(function (k) { return SN[k] || k; }).join(' + ')) + '<small class="mono">' + brl(w.amount_cents) + '</small></td><td>' + (w.contact ? '<b>' + esc(w.contact) + '</b><small>' + esc(w.note || '') + '</small>' : '<small>Cliente ainda não informou</small>') + '</td><td><span class="chip ' + (dn ? 'ok' : 'warn') + '">' + (dn ? 'Entregue' : 'Pago') + '</span><small>' + dt(w.delivered_at || w.paid_at || w.created_at) + '</small></td><td>' + (dn ? '' : '<button class="btn sm" data-d="' + w.id + '">Marcar entregue</button>') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Nenhum serviço pago ainda.</td></tr>';
      }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
    }
    mn.onclick = function (e) { var d = e.target.closest('[data-d]'); if (d) confirmBox('Marcar como entregue?', 'O cliente passa a ver o serviço como entregue.', 'Marcar entregue', false, function () { return api('/services/' + d.dataset.d + '/deliver', {}).then(function () { toast('Serviço entregue'); load(); }); }); };
    load();
  }

  /* ---------- mercado livre ---------- */
  function vML(mn) {
    var TT = 'Integrações', SUB = 'Canais de venda, login Google e apps conectados pelos clientes.';
    mn.innerHTML = head(TT, SUB) + '<div class="empty">Carregando...</div>';
    var CH = { ml: 'Mercado Livre', shopee: 'Shopee', google: 'Google', app: 'App' };
    function load() {
      api('/integrations').then(function (r) {
        var k = function (l, v, cfg) { return '<div class="kc"><small>' + l + '</small><b>' + v.count + '</b><em>' + (v.configured ? 'integração ativa' : 'faltam as chaves do app') + '</em></div>'; };
        mn.innerHTML = head(TT, SUB) +
          (r.ml.configured ? '' : '<div class="an warn"><b>Mercado Livre sem chaves.</b> Faltam ML_CLIENT_ID e ML_CLIENT_SECRET.</div>') +
          '<div class="kp">' + k('Mercado Livre', r.ml) + k('Shopee', r.shopee) + k('Login com Google', r.google) +
          '<div class="kc"><small>Apps conectados</small><b>' + r.apps.reduce(function (n, x) { return n + x.count; }, 0) + '</b><em>' + (r.apps.length ? r.apps.map(function (x) { return esc(x.app) + ' ' + x.count; }).join(' · ') : 'nenhum ainda') + '</em></div></div>' +
          '<div class="tw"><div class="scr"><table><thead><tr><th>Cliente</th><th>Canal</th><th>Detalhe</th><th>Conectado em</th><th></th></tr></thead><tbody>' +
          (r.items.length ? r.items.map(function (c) { return '<tr><td><b>' + esc(c.name || '—') + '</b><small>' + esc(c.email || '') + '</small></td><td><span class="chip">' + esc(CH[c.channel] || c.channel) + '</span></td><td>' + esc(c.detail || '—') + '</td><td class="mono">' + dt(c.at) + '</td><td>' + (c.channel === 'ml' ? '<button class="btn ghost sm" data-dc="' + esc(c.id) + '" data-n="' + esc(c.detail || c.name || '') + '">Desconectar</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Nenhuma conexão ainda.</td></tr>') + '</tbody></table></div></div>';
        mn.onclick = function (e) { var b = e.target.closest('[data-dc]'); if (b) confirmBox('Desconectar ' + b.dataset.n + '?', 'O cliente precisa conectar de novo para voltar a usar as vendas.', 'Desconectar', true, function () { return api('/ml/' + b.dataset.dc + '/disconnect', {}).then(function () { toast('Conta desconectada'); load(); }); }); };
      }).catch(fail(mn, TT));
    }
    load();
  }

  /* ---------- controles da plataforma ---------- */
  function vPlataforma(mn) {
    mn.innerHTML = head('Controles', 'Manutenção, cadastros e comunicados para todos os usuários.') + '<div class="empty">Carregando...</div>';
    api('/settings').then(function (s) {
      var an = s.announce || { on: false, text: '', kind: 'info' };
      mn.innerHTML = head('Controles', 'Manutenção, cadastros e comunicados para todos os usuários.') +
        '<div class="card"><h2>Comunicado no painel</h2><p class="sub">Aparece como uma faixa no topo do painel de todos os usuários.</p><form id="af"><label class="sw"><input type="checkbox" name="on"' + (an.on ? ' checked' : '') + '><span>Mostrar comunicado</span></label><label>Texto<input class="f" name="text" maxlength="240" value="' + esc(an.text) + '" placeholder="Ex.: Nova integração com fornecedores chegando esta semana."></label><label>Tipo<select class="f" name="kind"><option value="info"' + (an.kind === 'info' ? ' selected' : '') + '>Informativo</option><option value="warn"' + (an.kind === 'warn' ? ' selected' : '') + '>Aviso</option></select></label><button class="btn" type="submit">Salvar comunicado</button></form></div>' +
        '<div class="card sec2"><h2>Novos cadastros</h2><p class="sub">Feche para impedir contas novas (quem já tem conta continua entrando).</p><form id="sf"><label class="sw"><input type="checkbox" name="open"' + (s.signups_open ? ' checked' : '') + '><span>Cadastros abertos</span></label><button class="btn" type="submit">Salvar</button></form></div>' +
        '<div class="card sec2"><h2>Modo manutenção</h2><p class="sub">Quando ligado, os usuários não conseguem usar o painel e veem a mensagem abaixo. Webhooks de pagamento e este admin continuam funcionando.</p><form id="mf"><label class="sw"><input type="checkbox" name="on"' + (s.maintenance ? ' checked' : '') + '><span>Ligar modo manutenção</span></label><label>Mensagem exibida<input class="f" name="msg" maxlength="200" value="' + esc(s.message) + '" placeholder="A Stark está em manutenção rápida. Volte em alguns minutos."></label><button class="btn" type="submit">Salvar</button></form></div>';
      var reload = function () { toast('Salvo'); vPlataforma(mn); };
      var af = mn.querySelector('#af'); af.onsubmit = function (e) { e.preventDefault(); var f = af.elements; api('/settings', { announce_on: f.on.checked, announce_text: f.text.value, announce_kind: f.kind.value }).then(reload).catch(function (er) { toast(er.message); }); };
      var sf = mn.querySelector('#sf'); sf.onsubmit = function (e) { e.preventDefault(); var open = sf.elements.open.checked;
        confirmBox(open ? 'Abrir cadastros?' : 'Fechar cadastros?', open ? 'Qualquer pessoa pode criar conta.' : 'Ninguém consegue criar conta nova até você reabrir.', 'Confirmar', !open, function () { return api('/settings', { signups_open: open }).then(reload); }); };
      var f = mn.querySelector('#mf'); f.onsubmit = function (e) { e.preventDefault(); var on = f.elements.on.checked;
        confirmBox(on ? 'Ligar modo manutenção?' : 'Salvar configurações?', on ? 'Todos os usuários ficam sem acesso até você desligar.' : 'Aplicar agora.', 'Confirmar', on, function () { return api('/settings', { maintenance: on, message: f.elements.msg.value }).then(reload); }); };
    }).catch(fail(mn, 'Controles'));
  }

  /* ---------- sistema ---------- */
  function vSistema(mn) {
    mn.innerHTML = head('Sistema', 'Saúde da plataforma e integrações configuradas.') + '<div class="empty">Carregando...</div>';
    api('/system').then(function (s) {
      var NAMES = { ML_CLIENT_ID: ['Mercado Livre · ID do app', 'Libera depois da aprovação do app'], ML_CLIENT_SECRET: ['Mercado Livre · segredo', ''], SESSION_SECRET: ['Segredo das sessões', 'Obrigatório'], APPLYFY_PUBLIC_KEY: ['Applyfy · chave pública', 'Cobrança'], APPLYFY_SECRET_KEY: ['Applyfy · chave secreta', 'Cobrança'], RESEND_API_KEY: ['E-mail (Resend)', 'Avisos e redefinição de senha'], GOOGLE_CLIENT_ID: ['Login Google · ID', ''], GOOGLE_CLIENT_SECRET: ['Login Google · segredo', ''], ANTHROPIC_API_KEY: ['IA (respostas automáticas)', ''], TURNSTILE_SECRET: ['Turnstile (anti-robô)', ''], SHOPEE_PARTNER_ID: ['Shopee · ID do parceiro', 'Libera depois da aprovação do app'], SHOPEE_PARTNER_KEY: ['Shopee · chave do parceiro', ''] };
      var CN = { accounts: 'Contas', subscriptions: 'Assinaturas', ml_connections: 'Conexões Mercado Livre', shopee_connections: 'Conexões Shopee', google_identities: 'Contas Google ligadas', app_connections: 'Apps conectados', catalog: 'Produtos no catálogo', my_suppliers: 'Fornecedores salvos', events: 'Eventos de venda', notifications: 'Notificações', referrals: 'Indicações', admin_audit: 'Registros de auditoria' };
      mn.innerHTML = head('Sistema', 'Saúde da plataforma e integrações configuradas.') +
        '<div class="g2"><div class="card"><h2>Integrações</h2><p class="sub">Só mostra se existe, nunca o valor</p><div class="ok-l">' + Object.keys(NAMES).map(function (k) { var on = s.secrets[k]; return '<div><div><b>' + esc(NAMES[k][0]) + '</b>' + (NAMES[k][1] ? '<small class="muted">' + esc(NAMES[k][1]) + '</small>' : '') + '</div><span class="chip ' + (on ? 'ok' : 'warn') + '">' + (on ? 'Configurado' : 'Pendente') + '</span></div>'; }).join('') + '</div></div>' +
        '<div class="card"><h2>Dados</h2><p class="sub">Registros no banco</p><div class="ok-l">' + Object.keys(CN).map(function (k) { return '<div><span>' + CN[k] + '</span><b class="mono">' + (s.counts[k] == null ? '—' : s.counts[k]) + '</b></div>'; }).join('') + '</div></div></div>' +
        '<div class="card"><h2>Endereço público</h2><p class="sub">Usado nos links de e-mail e retorno de pagamento</p><code>' + esc(s.app_url) + '</code></div>';
    }).catch(fail(mn, 'Sistema'));
  }

  /* ---------- segurança ---------- */
  function vSeguranca(mn) {
    mn.innerHTML = head('Acesso e segurança', 'Quem entrou no admin e como ele está protegido.') + '<div class="empty">Carregando...</div>';
    function load() {
      api('/security').then(function (s) {
        mn.innerHTML = head('Acesso e segurança', 'Quem entrou no admin e como ele está protegido.') +
          '<div class="kp"><div class="kc"><small>Logins falhos em 24 h</small><b>' + s.failed24 + '</b></div><div class="kc"><small>Sessões abertas</small><b>' + s.sessions.length + '</b></div><div class="kc"><small>Restrição por IP</small><b>' + (s.ip_allowlist ? 'Ligada' : 'Desligada') + '</b></div></div>' +
          '<div class="card"><h2>Sessões abertas</h2><p class="sub">Expiram após 30 minutos sem uso e 8 horas no total.</p><div class="tw"><div class="scr"><table><thead><tr><th>Início</th><th>Última atividade</th><th>IP</th><th></th></tr></thead><tbody>' +
          s.sessions.map(function (x) { return '<tr><td class="mono">' + dt(x.created_at) + '</td><td class="mono">' + dt(x.last_seen) + '</td><td class="mono">' + esc(x.ip) + '</td><td>' + (x.current ? '<span class="chip ok">Esta sessão</span>' : '<button class="btn ghost sm" data-rv="' + esc(x.h) + '">Encerrar</button>') + '</td></tr>'; }).join('') + '</tbody></table></div></div><div class="acts"><button class="btn ghost" id="rv" type="button">Encerrar todas as sessões</button></div></div>' +
          '<div class="g2 sec2"><div class="card"><h2>Últimos logins</h2><p class="sub">Entradas bem-sucedidas</p><ul class="li">' + (s.logins.length ? s.logins.map(function (l) { return '<li><b class="mono">' + dt(l.at) + '</b><small class="mono">' + esc(l.ip) + '</small></li>'; }).join('') : '<li class="muted">Sem registros.</li>') + '</ul></div>' +
          '<div class="card"><h2>Tentativas falhas</h2><p class="sub">Senha, e-mail ou código errados</p><ul class="li">' + (s.recent.length ? s.recent.map(function (l) { return '<li><b class="mono">' + dt(l.at) + '</b><small class="mono">' + esc(l.ip) + '</small></li>'; }).join('') : '<li class="muted">Nenhuma. Tudo certo.</li>') + '</ul></div></div>';
        mn.onclick = function (e) { var b = e.target.closest('[data-rv]'); if (b) confirmBox('Encerrar esta sessão?', 'Quem estiver usando ela é desconectado.', 'Encerrar', true, function () { return api('/sessions/' + b.dataset.rv + '/revoke', {}).then(function () { toast('Sessão encerrada'); load(); }); }); };
        mn.querySelector('#rv').onclick = function () { confirmBox('Encerrar todas as sessões?', 'Você também será desconectado.', 'Encerrar', true, function () { return api('/sessions/revoke-all', {}).then(function () { loginView(); }); }); };
      }).catch(fail(mn, 'Acesso e segurança'));
    }
    load();
  }

  /* ---------- auditoria ---------- */
  var AU = { q: '', page: 0 };
  function vAuditoria(mn) {
    mn.innerHTML = head('Auditoria', 'Tudo o que foi feito no admin, com data e IP.') + '<div class="tb"><input class="f" id="q" type="search" placeholder="Filtrar por ação ou detalhe (ex.: ban, plan, login)" value="' + esc(AU.q) + '"></div><div class="tw"><div class="scr"><table><thead><tr><th>Quando</th><th>Ação</th><th>Detalhe</th><th>IP</th></tr></thead><tbody id="tb"><tr><td colspan="4" class="empty">Carregando...</td></tr></tbody></table></div><div class="pg" id="pg"></div></div>';
    var t; mn.querySelector('#q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { AU.q = v; AU.page = 0; load(); }, 350); };
    function load() {
      api('/audit?q=' + encodeURIComponent(AU.q) + '&page=' + AU.page).then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        tb.innerHTML = r.items.length ? r.items.map(function (l) { var det = ''; try { var o = JSON.parse(l.detail || '{}'); det = Object.keys(o).map(function (k) { var v = o[k]; return k + ': ' + (v && typeof v === 'object' ? JSON.stringify(v) : v); }).join(' · '); } catch (e) {} return '<tr><td class="mono">' + dt(l.at) + '</td><td><b>' + esc(AL[l.action] || l.action) + '</b></td><td>' + esc(det) + '</td><td class="mono">' + esc(l.ip || '') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="empty">Sem registros.</td></tr>';
        pager(mn.querySelector('#pg'), r, 50, function (p) { AU.page = p; load(); }, 'registros');
      }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
    }
    load();
  }

  var VIEWS = { visao: vVisao, usuarios: vUsuarios, assinaturas: vAssinaturas, saques: vSaques, servicos: vServicos, ml: vML, plataforma: vPlataforma, sistema: vSistema, seguranca: vSeguranca, auditoria: vAuditoria };
  function route() { if (!csrf) return; var s = shell(); VIEWS[s.view](s.mn); window.scrollTo(0, 0); }
  function boot() {
    return fetch('/api/stk/session', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : { auth: false }; }).then(function (j) {
      if (!j.auth) return loginView(); csrf = j.csrf; PLANS = j.plans || [];
      return api('/stats').then(function (s) { BADGE = s.withdrawals.count; }).catch(function () {}).then(route);
    }).catch(function () { loginView('Não foi possível conectar.'); });
  }
  window.addEventListener('hashchange', route);
  boot();
})();
