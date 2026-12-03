(function () {
  'use strict';
  var app = document.getElementById('app'), csrf = '', PLANS = [];
  var ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M5 10v10h14V10"/></svg>',
    users: '<svg viewBox="0 0 24 24"><path d="M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 11a4 4 0 100-8 4 4 0 000 8zM22 20v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/></svg>',
    cash: '<svg viewBox="0 0 24 24"><path d="M3 7h18v10H3zM12 14a2 2 0 100-4 2 2 0 000 4zM6 10v.01M18 14v.01"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
    log: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>'
  };
  var NAV = [['visao', 'Visão geral', 'home'], ['usuarios', 'Usuários', 'users'], ['saques', 'Saques', 'cash'], ['plataforma', 'Plataforma', 'gear'], ['auditoria', 'Auditoria', 'log']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function brl(c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function dt(t) { return t ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; }
  function d(t) { return t ? new Date(t).toLocaleDateString('pt-BR') : '—'; }
  function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200); }
  var PN = function (id) { var p = PLANS.filter(function (x) { return x.id === id; })[0]; return p ? p.name : (id || '—'); };

  function api(path, body, method) {
    var o = { method: method || (body ? 'POST' : 'GET'), credentials: 'same-origin', headers: {} };
    if (o.method !== 'GET') { o.headers['content-type'] = 'application/json'; o.headers['x-csrf-token'] = csrf; o.body = JSON.stringify(body || {}); }
    return fetch('/api/admin' + path, o).then(function (r) {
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
      fetch('/api/admin/login', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: f.elements.email.value, password: f.elements.password.value, code: f.elements.code.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Erro ' + r.status); return j; }); })
        .then(function (j) { csrf = j.csrf; return boot(); })
        .catch(function (er) { loginView(er.message); });
    };
  }

  /* ---------- estrutura ---------- */
  function shell() {
    var h = location.hash.slice(1) || 'visao'; if (!NAV.some(function (n) { return n[0] === h; })) h = 'visao';
    var links = function (cls) { return NAV.map(function (n) { return '<a class="' + (cls ? '' : 'nv ') + (n[0] === h ? 'on' : '') + '" href="#' + n[0] + '">' + ICON[n[2]] + (cls ? '<span>' + esc(n[1]) + '</span>' : esc(n[1])) + '</a>'; }).join(''); };
    app.innerHTML = '<div class="sh"><aside class="side"><img src="/painel/stark-mark.png" alt="Stark"><div class="tag">Admin</div>' + links(0) + '<div class="sp"></div><button class="btn ghost sm" id="out" type="button">Sair</button></aside><main class="mn" id="mn"></main></div><nav class="mtabs">' + links(1) + '</nav>';
    app.querySelector('#out').onclick = function () { api('/logout', {}).then(function () { loginView(); }).catch(function () {}); };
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

  /* ---------- visão geral ---------- */
  function vVisao(mn) {
    mn.innerHTML = head('Visão geral', 'Resumo da plataforma agora.') + '<div class="empty">Carregando...</div>';
    api('/stats').then(function (s) {
      var k = function (l, v, e) { return '<div class="kc"><small>' + l + '</small><b>' + v + '</b>' + (e ? '<em>' + e + '</em>' : '') + '</div>'; };
      var max = Math.max(1, s.active), bars = PLANS.map(function (p) { var n = s.byPlan[p.id] || 0; return '<div class="bar"><span>' + esc(p.name) + '</span><i><b></b></i><span class="mono">' + n + '</span></div>'; }).join('');
      mn.innerHTML = head('Visão geral', 'Resumo da plataforma agora.', s.maintenance ? '<span class="chip warn">Modo manutenção ligado</span>' : '') +
        '<div class="kp">' + k('Receita mensal (MRR)', brl(s.mrr_cents), 'estimada pelas assinaturas ativas') + k('Assinaturas ativas', s.active) + k('Usuários', s.total, s.d7 + ' novos em 7 dias · ' + s.d30 + ' em 30') + k('Aguardando pagamento', s.pending) + k('Vencidas ou canceladas', s.inactive) + k('Banidos', s.banned) + k('Mercado Livre conectado', s.ml) + k('Saques pendentes', s.withdrawals.count, brl(s.withdrawals.cents)) + '</div>' +
        '<div class="card"><h2>Assinaturas ativas por plano</h2><div class="bars" id="bars">' + bars + '</div></div>';
      var bs = mn.querySelectorAll('.bar i b'); var i = 0; PLANS.forEach(function (p) { var n = s.byPlan[p.id] || 0; bs[i++].style.width = Math.round(n / max * 100) + '%'; });
    }).catch(function (e) { if (e.message !== 'sessão') mn.innerHTML = head('Visão geral') + '<div class="err">' + esc(e.message) + '</div>'; });
  }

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
    mn.innerHTML = head('Usuários', 'Busque, veja detalhes, mude o plano ou bana uma conta.') +
      '<div class="tb"><input class="f" id="q" type="search" placeholder="Buscar por nome, e-mail ou telefone" value="' + esc(US.q) + '"><select class="f" id="fl">' +
      [['all', 'Todos'], ['active', 'Com plano ativo'], ['pending', 'Aguardando pagamento'], ['expired', 'Vencidos ou cancelados'], ['nosub', 'Sem assinatura'], ['banned', 'Banidos']].map(function (o) { return '<option value="' + o[0] + '"' + (US.f === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="tw"><div class="scr"><table><thead><tr><th>Usuário</th><th>Plano</th><th>Status</th><th>Válido até</th><th>Cadastro</th></tr></thead><tbody id="tb"><tr><td colspan="5" class="empty">Carregando...</td></tr></tbody></table></div><div class="pg" id="pg"></div></div>';
    var t; mn.querySelector('#q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { US.q = v; US.page = 0; load(); }, 350); };
    mn.querySelector('#fl').onchange = function () { US.f = this.value; US.page = 0; load(); };
    function load() {
      api('/users?q=' + encodeURIComponent(US.q) + '&f=' + US.f + '&page=' + US.page).then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        tb.innerHTML = r.items.length ? r.items.map(function (u) { return '<tr class="cl" data-id="' + esc(u.id) + '"><td><b>' + esc(u.name) + '</b><small>' + esc(u.email) + '</small></td><td>' + (u.plan ? esc(PN(u.plan)) + (u.cycle === 'year' ? ' <small>anual</small>' : '') : '—') + '</td><td>' + statusChip(u) + '</td><td class="mono">' + d(u.paid_until) + '</td><td class="mono">' + d(u.created_at) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Nenhum usuário encontrado.</td></tr>';
        var pages = Math.max(1, Math.ceil(r.total / 25));
        mn.querySelector('#pg').innerHTML = '<span>' + r.total + ' usuário' + (r.total === 1 ? '' : 's') + ' · página ' + (r.page + 1) + ' de ' + pages + '</span><span class="row"><button class="btn ghost sm" id="pv"' + (r.page ? '' : ' disabled') + '>Anterior</button><button class="btn ghost sm" id="nx"' + (r.page + 1 < pages ? '' : ' disabled') + '>Próxima</button></span>';
        mn.querySelector('#pv').onclick = function () { US.page--; load(); }; mn.querySelector('#nx').onclick = function () { US.page++; load(); };
      }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
    }
    mn.querySelector('#tb').onclick = function (e) { var tr = e.target.closest('tr[data-id]'); if (tr) userModal(tr.dataset.id, load); };
    load();
  }
  function userModal(id, refresh) {
    var m = modal('<div class="empty">Carregando...</div>', true);
    function draw() {
      api('/users/' + id).then(function (u) {
        var a = u.account, s = u.subscription;
        m.el.querySelector('.md').innerHTML = '<div class="md-h"><div><h2>' + esc(a.name) + '</h2><span class="muted">' + esc(a.email) + '</span></div><button class="x" type="button" aria-label="Fechar">×</button></div>' +
          (a.banned ? '<div class="err"><b>Conta banida</b> em ' + dt(a.banned_at) + '. Motivo: ' + esc(a.ban_reason || '—') + '</div>' : '') +
          '<dl class="kv"><dt>Plano</dt><dd>' + (s ? esc(PN(s.plan)) + (s.cycle === 'year' ? ' (anual)' : '') + ' · ' + (s.active ? '<span class="chip ok">Ativo</span>' : '<span class="chip">' + esc(s.status) + '</span>') + ' · origem: ' + esc(s.method) : 'Sem assinatura') + '</dd>' +
          '<dt>Válido até</dt><dd>' + (s ? d(s.paid_until) : '—') + '</dd><dt>Telefone</dt><dd>' + esc(a.phone) + '</dd><dt>CPF</dt><dd>' + esc(a.document) + '</dd><dt>Nicho</dt><dd>' + esc(a.niche || '—') + '</dd>' +
          '<dt>Mercado Livre</dt><dd>' + esc(u.ml || 'não conectado') + '</dd><dt>Produtos</dt><dd>' + u.products + '</dd><dt>Indicações</dt><dd>' + u.referrals + '</dd><dt>Cadastro</dt><dd>' + dt(a.created_at) + '</dd></dl>' +
          '<div class="sec"><h2>Alterar plano</h2><p class="muted">Define o plano e libera o acesso até a data escolhida, sem cobrança.</p><form id="pf"><div class="row"><label>Plano<select class="f" name="plan">' + PLANS.map(function (p) { return '<option value="' + p.id + '"' + (s && s.plan === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '<option value="none">Remover plano (cancelar)</option></select></label><label>Ciclo<select class="f" name="cycle"><option value="month">Mensal</option><option value="year"' + (s && s.cycle === 'year' ? ' selected' : '') + '>Anual</option></select></label><label>Dias de acesso<input class="f mono" name="days" type="number" min="1" max="3660" value="31"></label></div><button class="btn" type="submit">Salvar plano</button></form></div>' +
          '<div class="sec"><h2>' + (a.banned ? 'Desbanir' : 'Banir conta') + '</h2>' + (a.banned ? '<div class="acts"><button class="btn" id="ub" type="button">Desbanir usuário</button></div>' :
            '<p class="muted">O usuário perde o acesso na hora. A assinatura não é cancelada.</p><form id="bf"><label>Motivo<input class="f" name="reason" maxlength="200" required placeholder="Ex.: fraude, chargeback, abuso"></label><button class="btn danger" type="submit">Banir usuário</button></form>') + '</div>' +
          (u.log.length ? '<div class="sec"><h2>Histórico de ações</h2><ul class="lgs">' + u.log.map(function (l) { return '<li><b>' + esc(l.action) + '</b> · ' + dt(l.at) + '</li>'; }).join('') + '</ul></div>' : '');
        m.el.querySelector('.x').onclick = m.close;
        var pf = m.el.querySelector('#pf'); pf.onsubmit = function (e) { e.preventDefault(); var f = pf.elements, none = f.plan.value === 'none';
          confirmBox(none ? 'Remover plano?' : 'Confirmar alteração de plano?', none ? 'O acesso do usuário é encerrado agora.' : 'Plano ' + PN(f.plan.value) + ', ' + (f.cycle.value === 'year' ? 'anual' : 'mensal') + ', com ' + f.days.value + ' dias de acesso a partir de hoje.', 'Confirmar', none, function () { return api('/users/' + id + '/plan', { plan: f.plan.value, cycle: f.cycle.value, days: Number(f.days.value) }).then(function () { toast('Plano atualizado'); draw(); refresh(); }); }); };
        var bf = m.el.querySelector('#bf'); if (bf) bf.onsubmit = function (e) { e.preventDefault(); var r = bf.elements.reason.value;
          confirmBox('Banir ' + a.name + '?', 'A conta perde o acesso imediatamente. Você pode desbanir depois.', 'Banir', true, function () { return api('/users/' + id + '/ban', { reason: r }).then(function () { toast('Usuário banido'); draw(); refresh(); }); }); };
        var ub = m.el.querySelector('#ub'); if (ub) ub.onclick = function () { confirmBox('Desbanir ' + a.name + '?', 'A conta volta a ter acesso.', 'Desbanir', false, function () { return api('/users/' + id + '/unban', {}).then(function () { toast('Usuário desbanido'); draw(); refresh(); }); }); };
      }).catch(function (e) { m.el.querySelector('.md').innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
    }
    draw();
  }

  /* ---------- saques ---------- */
  function vSaques(mn) {
    mn.innerHTML = head('Saques de indicação', 'Pedidos de saque das comissões de indicação.') + '<div class="tw"><div class="scr"><table><thead><tr><th>Quem</th><th>Valor</th><th>Chave Pix</th><th>Status</th><th></th></tr></thead><tbody id="tb"><tr><td colspan="5" class="empty">Carregando...</td></tr></tbody></table></div></div>';
    function load() {
      api('/withdrawals').then(function (r) {
        var tb = mn.querySelector('#tb'); if (!tb) return;
        var L = { requested: ['Pendente', 'warn'], paid: ['Pago', 'ok'], rejected: ['Recusado', 'bad'] };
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

  /* ---------- plataforma ---------- */
  function vPlataforma(mn) {
    mn.innerHTML = head('Plataforma', 'Controles gerais e segurança.') + '<div class="empty">Carregando...</div>';
    api('/settings').then(function (s) {
      mn.innerHTML = head('Plataforma', 'Controles gerais e segurança.') +
        '<div class="card"><h2>Modo manutenção</h2><p class="muted">Quando ligado, os usuários não conseguem usar o painel e veem a mensagem abaixo. Webhooks de pagamento e este admin continuam funcionando.</p><form id="mf"><label class="sw"><input type="checkbox" name="on"' + (s.maintenance ? ' checked' : '') + '><span>Ligar modo manutenção</span></label><label>Mensagem exibida<input class="f" name="msg" maxlength="200" value="' + esc(s.message) + '" placeholder="A Stark está em manutenção rápida. Volte em alguns minutos."></label><button class="btn" type="submit">Salvar</button></form></div>' +
        '<div class="card sec2"><h2>Segurança do admin</h2><p class="muted">Sessões expiram após 30 minutos sem uso e 8 horas no total. Encerrar todas desconecta qualquer navegador logado.</p><div class="acts"><button class="btn ghost" id="rv" type="button">Encerrar todas as sessões do admin</button></div></div>';
      var f = mn.querySelector('#mf'); f.onsubmit = function (e) { e.preventDefault(); var on = f.elements.on.checked;
        confirmBox(on ? 'Ligar modo manutenção?' : 'Salvar configurações?', on ? 'Todos os usuários ficam sem acesso até você desligar.' : 'Aplicar agora.', 'Confirmar', on, function () { return api('/settings', { maintenance: on, message: f.elements.msg.value }).then(function () { toast('Configuração salva'); vPlataforma(mn); }); }); };
      mn.querySelector('#rv').onclick = function () { confirmBox('Encerrar todas as sessões?', 'Você também será desconectado.', 'Encerrar', true, function () { return api('/sessions/revoke-all', {}).then(function () { loginView(); }); }); };
    }).catch(function (e) { if (e.message !== 'sessão') mn.innerHTML = head('Plataforma') + '<div class="err">' + esc(e.message) + '</div>'; });
  }

  /* ---------- auditoria ---------- */
  var AL = { login: 'Entrou', login_failed: 'Tentativa de login falhou', logout: 'Saiu', ban: 'Baniu usuário', unban: 'Desbaniu usuário', plan: 'Alterou plano', maintenance: 'Modo manutenção', withdrawal_pay: 'Saque pago', withdrawal_reject: 'Saque recusado', revoke_all_sessions: 'Encerrou todas as sessões' };
  function vAuditoria(mn) {
    mn.innerHTML = head('Auditoria', 'Últimas 150 ações no admin.') + '<div class="tw"><div class="scr"><table><thead><tr><th>Quando</th><th>Ação</th><th>Detalhe</th><th>IP</th></tr></thead><tbody id="tb"><tr><td colspan="4" class="empty">Carregando...</td></tr></tbody></table></div></div>';
    api('/audit').then(function (r) {
      var tb = mn.querySelector('#tb'); if (!tb) return;
      tb.innerHTML = r.items.length ? r.items.map(function (l) { var det = ''; try { var o = JSON.parse(l.detail || '{}'); det = Object.keys(o).map(function (k) { var v = o[k]; return k + ': ' + (v && typeof v === 'object' ? JSON.stringify(v) : v); }).join(' · '); } catch (e) {} return '<tr><td class="mono">' + dt(l.at) + '</td><td><b>' + esc(AL[l.action] || l.action) + '</b></td><td>' + esc(det) + '</td><td class="mono">' + esc(l.ip || '') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="empty">Sem registros.</td></tr>';
    }).catch(function (e) { if (e.message !== 'sessão') toast(e.message); });
  }

  var VIEWS = { visao: vVisao, usuarios: vUsuarios, saques: vSaques, plataforma: vPlataforma, auditoria: vAuditoria };
  function route() { if (!csrf) return; var s = shell(); VIEWS[s.view](s.mn); }
  function boot() {
    return fetch('/api/admin/session', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : { auth: false }; }).then(function (j) {
      if (!j.auth) return loginView(); csrf = j.csrf; PLANS = j.plans || []; route();
    }).catch(function () { loginView('Não foi possível conectar.'); });
  }
  window.addEventListener('hashchange', route);
  boot();
})();
