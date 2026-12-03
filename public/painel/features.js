window.starkFeatures = function (app) {
  'use strict';
  var V = app.VIEWS, api = app.api, esc = app.esc, money = app.brl, head = app.head, toast = app.toast;
  var logo = '<img class="ml-logo" src="/mercado-livre.png" alt="Mercado Livre">';
  var intro = function (s) { return '<p class="intro">' + s + '</p>'; };
  var failure = function (el, e) { if (el.isConnected) el.innerHTML = '<div class="empty error">' + esc(e.message) + '</div>'; };
  var date = function (v) { return v ? new Date(v).toLocaleString('pt-BR') : 'Ainda não consultado'; };
  V.fornecedores = function (m) {
    var margin = 30, sort = 'sold', supF = '', data = null, done = {}, tm = null;
    var NICHES = ['Casa e cozinha', 'Fones e áudio', 'Pet shop', 'Beleza', 'Fitness', 'Ferramentas', 'Organização'];
    var LV = { platinum: 'MercadoLíder Platinum', gold: 'MercadoLíder Gold' };
    m.innerHTML = head('Produtos em alta', logo) + intro('A Stark pesquisa o Mercado Livre, ordena pelo que mais vende e mostra só fornecedores bem avaliados. Escolha um e a Stark monta o produto com fotos, título e descrição originais.') +
      '<form class="searchbar pm-search" id="search"><input class="f" name="q" minlength="2" maxlength="60" required placeholder="Pesquise um nicho: casa e cozinha, fones, pet shop" aria-label="Nicho ou produto"><button class="btn">Pesquisar</button></form>' +
      '<div class="pm-chips" id="niches">' + NICHES.map(function (n) { return '<button type="button" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>' +
      '<div id="sups"></div><div class="pm-bar" id="bar" hidden><div class="pm-sort" id="sort"><button type="button" data-s="sold" class="on">Mais vendidos</button><button type="button" data-s="price">Menor preço</button><button type="button" data-s="sup">Melhor fornecedor</button></div><label class="pm-mg">Margem <select class="f" id="mg"><option>20</option><option selected>30</option><option>40</option><option>50</option><option>70</option></select> %</label></div>' +
      '<div id="results" class="pm-grid" aria-live="polite"></div>';
    var form = m.querySelector('form'), results = m.querySelector('#results'), sups = m.querySelector('#sups'), bar = m.querySelector('#bar');
    var img = function (u) { return String(u || '').replace(/^http:/, 'https:').replace(/-I\.jpg$/, '-O.jpg'); };
    var pot = function (i, s) { var sold = i.sold_quantity || 0; return Math.round(Math.min(100, (Math.log10(sold + 1) / 4.2) * 70 + (s ? s.score : 0) * 0.3)); };
    var potLabel = function (v) { return v >= 75 ? 'Potencial muito alto' : v >= 55 ? 'Potencial alto' : v >= 35 ? 'Potencial médio' : 'Potencial baixo'; };
    var sold = function (n) { return n ? n.toLocaleString('pt-BR') + (n >= 1000 ? '+' : '') + ' vendidos' : 'Novo no ranking'; };
    function skeleton() { results.innerHTML = [1, 2, 3, 4, 5, 6].map(function () { return '<div class="pm-card pm-sk"><div class="pm-img"></div><div class="pm-body"><i></i><i></i><i style="width:45%"></i></div></div>'; }).join(''); sups.innerHTML = ''; bar.hidden = true; }
    function draw() {
      if (!data) return;
      var by = {}; data.suppliers.forEach(function (s) { by[s.seller_id] = s; });
      sups.innerHTML = data.suppliers.length ? '<div class="pm-sups"><div class="pm-sh"><b>Fornecedores verificados</b><span>' + data.suppliers.length + ' conectados a esta pesquisa</span></div><div class="pm-sl">' + data.suppliers.slice(0, 8).map(function (s) { return '<button type="button" class="pm-sc' + (supF === s.seller_id ? ' on' : '') + '" data-sup="' + esc(s.seller_id) + '"><b>' + esc(s.nickname) + '</b><span>' + esc(LV[s.level] || 'Vendedor') + '</span><small>' + (s.positive * 100).toFixed(1).replace('.', ',') + '% positivas · ' + s.completed.toLocaleString('pt-BR') + ' vendas</small></button>'; }).join('') + '</div></div>' : '';
      var items = data.items.filter(function (i) { return !supF || String(i.seller.id) === supF; }).slice();
      items.sort(function (a, b) { return sort === 'price' ? a.price - b.price : sort === 'sup' ? ((by[String(b.seller.id)] || {}).score || 0) - ((by[String(a.seller.id)] || {}).score || 0) : (b.sold_quantity || 0) - (a.sold_quantity || 0); });
      bar.hidden = !data.items.length;
      results.innerHTML = items.length ? items.map(function (i, k) {
        var s = by[String(i.seller.id)] || null, p = pot(i, s), sale = Math.round(i.price * (1 + margin / 100) * 100) / 100, ok = done[i.id];
        return '<article class="pm-card" style="--i:' + Math.min(k, 12) + '"><div class="pm-img"><img src="' + esc(img(i.thumbnail)) + '" data-fb="' + esc(String(i.thumbnail || '').replace(/^http:/, 'https:')) + '" alt="' + esc(i.title) + '" loading="lazy"><span class="pm-tag p' + (p >= 55 ? 'h' : 'm') + '">' + potLabel(p) + '</span></div>' +
          '<div class="pm-body"><div class="pm-sold">' + sold(i.sold_quantity) + '</div><h3>' + esc(i.title) + '</h3><div class="pm-price">' + money(i.price) + '<small> no fornecedor</small></div>' +
          '<div class="pm-meter" title="' + potLabel(p) + '"><i style="width:' + p + '%"></i></div>' +
          '<div class="pm-sup"><b>' + esc(s ? s.nickname : 'Fornecedor') + '</b>' + (s ? '<span>' + esc(LV[s.level] || 'Vendedor') + ' · ' + (s.positive * 100).toFixed(1).replace('.', ',') + '% positivas</span>' : '') + '</div>' +
          '<div class="pm-calc">Seu preço sugerido <b>' + money(sale) + '</b><span>Lucro bruto de ' + money(sale - i.price) + ' por venda (margem ' + margin + '%)</span></div>' +
          '<div class="pm-act">' + (ok ? '<a class="btn btn--ghost" href="#produtos">Produto montado ✓ Ver em Meus produtos</a>' : '<button class="btn" data-import="' + esc(i.id) + '">Montar produto</button>') + (i.permalink ? '<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + esc(i.permalink) + '">Ver anúncio</a>' : '') + '</div></div></article>';
      }).join('') : '<div class="empty">Nenhum produto elegível neste nicho. Experimente outro termo.</div>';
      results.querySelectorAll('img[data-fb]').forEach(function (im) { im.onerror = function () { im.onerror = null; im.src = im.dataset.fb; }; });
    }
    async function run(q) {
      q = String(q || '').trim(); if (q.length < 2) return;
      form.elements.q.value = q; supF = ''; skeleton();
      var key = 'pm:' + q.toLowerCase();
      try { var c = sessionStorage.getItem(key); if (c) { var o = JSON.parse(c); if (Date.now() - o.t < 6e5) { data = o.d; draw(); return; } } } catch (e) {}
      try {
        var d = await api('/api/suppliers?q=' + encodeURIComponent(q)); if (!m.contains(results)) return;
        data = d; try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} draw();
      } catch (e) { failure(results, e); }
    }
    form.onsubmit = function (e) { e.preventDefault(); run(form.elements.q.value); };
    m.querySelector('#niches').onclick = function (e) { var b = e.target.closest('[data-n]'); if (b) run(b.dataset.n); };
    m.querySelector('#sort').onclick = function (e) { var b = e.target.closest('[data-s]'); if (!b) return; sort = b.dataset.s; m.querySelectorAll('#sort button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
    m.querySelector('#mg').onchange = function () { margin = Number(this.value) || 30; draw(); };
    sups.onclick = function (e) { var b = e.target.closest('[data-sup]'); if (!b) return; supF = supF === b.dataset.sup ? '' : b.dataset.sup; draw(); };
    results.onclick = async function (e) {
      var b = e.target.closest('[data-import]'); if (!b) return; b.disabled = true; b.textContent = 'Montando produto…';
      try { await api('/api/import', { item_id: b.dataset.import, markup_pct: margin }); done[b.dataset.import] = 1; toast('Produto montado com fotos, título e descrição. Revise em Meus produtos.'); draw(); }
      catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Montar produto'; }
    };
    api('/api/me').then(function (d) { var n = d && d.account && d.account.niche; run(n || NICHES[0]); }).catch(function () { run(NICHES[0]); });
  };
  V.calculadora = function (m) {
    var fields = [['cost', 'Custo do produto (R$)', 50], ['shipping', 'Frete pago por você (R$)', 10], ['fixed', 'Outros custos por venda (R$)', 6], ['fee', 'Tarifa do marketplace (%)', 14], ['tax', 'Impostos (%)', 6], ['margin', 'Margem líquida desejada (%)', 20]];
    m.innerHTML = head('Calculadora mágica') + intro('Descubra o preço que cobre seus custos e preserva sua margem. Ajuste as taxas reais da sua categoria; os valores iniciais são apenas exemplos.') + '<div class="calc-grid"><form class="lc calc-fields">' + fields.map(function (f) { return '<label>' + f[1] + '<input class="f" name="' + f[0] + '" type="number" min="0" max="' + (['fee', 'tax', 'margin'].includes(f[0]) ? '99' : '10000000') + '" step="0.01" required value="' + f[2] + '"></label>'; }).join('') + '</form><div class="calc-result" aria-live="polite"></div></div>';
    var form = m.querySelector('form'), result = m.querySelector('.calc-result'); form.onsubmit = function (e) { e.preventDefault(); };
    function calculate() {
      var values = fields.map(function (f) { return form.elements[f[0]].valueAsNumber; });
      if (!form.checkValidity() || values.some(function (x) { return !Number.isFinite(x); })) { result.textContent = 'Preencha todos os campos com valores válidos.'; return; }
      var cost = values[0] + values[1] + values[2], rate = (values[3] + values[4] + values[5]) / 100;
      if (rate >= 1) { result.textContent = 'A soma de tarifas, impostos e margem deve ser menor que 100%.'; return; }
      var price = Math.ceil(cost / (1 - rate) * 100) / 100, fees = price * (values[3] + values[4]) / 100, profit = price - cost - fees;
      result.innerHTML = '<span>Preço de venda sugerido</span><b>' + money(price) + '</b><span class="badge ok">Margem líquida · ' + values[5] + '%</span><dl><dt>Produto, frete e custos</dt><dd>' + money(cost) + '</dd><dt>Tarifas e impostos</dt><dd>' + money(fees) + '</dd><dt>Lucro por venda</dt><dd>' + money(profit) + '</dd></dl><p class="m">Estimativa. Não inclui custos que você não informou e não altera seus anúncios.</p>';
    }
    form.oninput = calculate; calculate();
  };
  V.monitor = function (m) {
    m.innerHTML = head('Preços e estoque') + intro('O monitor consulta o fornecedor em lotes a cada 5 minutos. Ative o estoque automático para enviar a quantidade disponível ao seu anúncio publicado. Seu preço de venda permanece sob seu controle.') + '<div class="list" id="monitor-list">Carregando…</div>';
    var list = m.querySelector('#monitor-list');
    async function load() {
      try { var d = await api('/api/monitor'); if (!list.isConnected) return;
        list.innerHTML = d.items.length ? d.items.map(function (i) {
          var delta = i.previous_price == null ? null : i.source_price - i.previous_price;
          return '<article class="lc" data-id="' + esc(i.id) + '"><div class="monitor-row">' + (i.picture ? '<img src="' + esc(i.picture) + '" alt="Foto do produto" loading="lazy">' : '<span></span>') + '<div><div class="t">' + esc(i.title) + '</div><div class="m">Última consulta: ' + date(i.checked_at) + '</div></div></div><div class="metrics"><div><small>Custo atual</small><b>' + money(i.source_price) + '</b></div><div><small>Variação do custo</small><b>' + (delta == null ? 'Sem comparação' : (delta > 0 ? '+' : '') + money(delta)) + '</b></div><div><small>Seu preço</small><b>' + money(i.sale_price) + '</b></div><div><small>Estoque informado</small><b>' + (i.source_stock == null ? 'Não consultado' : i.source_stock) + '</b></div></div>' + (i.sync_error ? '<p class="error">' + esc(i.sync_error) + '</p>' : '') + '<div class="row2"><label class="m"><input type="checkbox" data-stock ' + (i.stock_sync ? 'checked' : '') + '> Estoque automático' + (!i.published_item_id ? ' (após publicar)' : '') + '</label><button class="btn btn--ghost btn--sm" data-sync>Consultar agora</button></div></article>';
        }).join('') : '<div class="empty">Importe seu primeiro produto para acompanhar preços e estoque. <a href="#fornecedores">Encontrar produtos</a></div>';
      } catch (e) { failure(list, e); }
    }
    list.onchange = async function (e) { var b = e.target.closest('[data-stock]'); if (!b) return; b.disabled = true; try { await api('/api/monitor', { id: b.closest('[data-id]').dataset.id, enabled: b.checked }); toast(b.checked ? 'Sincronização de estoque ativada' : 'Sincronização desativada'); } catch (e) { b.checked = !b.checked; toast(e.message); } finally { b.disabled = false; } };
    list.onclick = async function (e) { var b = e.target.closest('[data-sync]'); if (!b) return; b.disabled = true; try { await api('/api/monitor/sync', { id: b.closest('[data-id]').dataset.id }); toast('Consulta concluída'); } catch (e) { toast(e.message); } finally { await load(); } }; load();
  };
  V.avaliacoes = function (m) {
    m.innerHTML = '<div class="mp-top"><div><h1 class="mp-h">Minhas avaliações</h1><p class="mp-sub">Suas notas privadas sobre fornecedores. Só você vê.</p></div><button class="btn" id="av-new" type="button">Avaliar fornecedor</button></div>' +
      '<div class="av-sum" id="av-sum"></div>' +
      '<form class="lc opform av-form" id="av-form" hidden><label>ID do fornecedor<input class="f" name="seller" inputmode="numeric" pattern="[0-9]{1,20}" required placeholder="ID exibido na busca de fornecedores"></label><label>Sua nota<select class="f" name="stars" required><option value="">Selecione</option><option value="5">5 · Excelente</option><option value="4">4 · Bom</option><option value="3">3 · Regular</option><option value="2">2 · Ruim</option><option value="1">1 · Muito ruim</option></select></label><label>Comentário<textarea name="note" maxlength="2000" rows="3" placeholder="Qualidade, prazo, embalagem e atendimento"></textarea></label><button class="btn">Salvar avaliação</button></form>' +
      '<div class="list" id="supplier-reviews"><div class="empty">Carregando...</div></div>' +
      '<h3 class="av-h">Comentários dos compradores</h3><p class="m" style="margin:0 0 10px">Amostra real dos seus produtos publicados no Mercado Livre.</p><div class="list" id="reviews"><div class="empty">Carregando...</div></div>';
    var reviews = m.querySelector('#reviews'), sum = m.querySelector('#av-sum'), supplier = m.querySelector('#supplier-reviews'), form = m.querySelector('#av-form'), nb = m.querySelector('#av-new');
    nb.onclick = function () { form.hidden = !form.hidden; if (!form.hidden) form.elements.seller.focus(); };
    var st = function (n) { n = Math.max(0, Math.min(5, n)); return '<span class="stars" aria-label="' + n + ' de 5 estrelas">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>'; };
    api('/api/reviews').then(function (d) { if (!reviews.isConnected) return;
      reviews.innerHTML = d.items.length ? d.items.map(function (r) { return '<article class="lc"><div class="r"><strong>' + esc(r.product) + '</strong>' + st(r.stars) + '</div><p class="note-body">' + esc(r.text) + '</p><span class="m">Origem: Mercado Livre</span></article>'; }).join('') : '<div class="empty">Ainda não há comentários nos produtos consultados.</div>';
    }).catch(function (e) { failure(reviews, e); });
    async function load() { try { var d = await api('/api/supplier-feedback'); if (!supplier.isConnected) return; var it = d.items || [];
      var avg = it.length ? (it.reduce(function (t, r) { return t + r.stars; }, 0) / it.length) : 0;
      sum.innerHTML = '<div><b>' + it.length + '</b><span>Avaliações feitas</span></div><div><b>' + (it.length ? avg.toFixed(1) : '–') + '</b><span>Sua nota média</span></div><div><b>' + it.filter(function (r) { return r.stars <= 2; }).length + '</b><span>Fornecedores mal avaliados</span></div>';
      supplier.innerHTML = it.map(function (r) { return '<article class="lc"><div class="r"><strong>Fornecedor ' + esc(r.seller_id) + '</strong>' + st(r.stars) + '</div>' + (r.note ? '<p class="note-body">' + esc(r.note) + '</p>' : '') + '<small class="m">Avaliado em ' + date(r.updated_at) + '</small></article>'; }).join('') || '<div class="empty">Você ainda não avaliou fornecedores. Toque em "Avaliar fornecedor" para começar.</div>'; } catch (e) { failure(supplier, e); } }
    form.onsubmit = async function (e) { e.preventDefault(); var b = form.querySelector('button'); b.disabled = true; try { await api('/api/supplier-feedback', { seller_id: form.elements.seller.value, stars: Number(form.elements.stars.value), note: form.elements.note.value }); form.reset(); form.hidden = true; toast('Avaliação salva'); await load(); } catch (e) { toast(e.message); } finally { b.disabled = false; } }; load();
  };
  V.meus = function (m) {
    m.innerHTML = head('Meus fornecedores') + intro('Cadastre os fornecedores com quem você já trabalha. Guarde contato, prazo e observações para decidir rápido na hora de comprar. Só você vê esta lista.') + '<div class="sd2"><div class="sd2-h"><div><h3>Fornecedores do Mercado Livre</h3><p class="m">Vendedores verificados (MercadoLíder, 95%+ de avaliações positivas e 500+ vendas). Conecte para guardar na sua lista.</p></div></div><form class="searchbar pm-search" id="dq"><input class="f" name="q" minlength="2" maxlength="60" placeholder="Filtrar por nicho: pet shop, fones, cozinha" aria-label="Nicho"><button class="btn">Buscar</button></form><div class="pm-chips" id="dn"></div><div class="sd2-g" id="dg"><div class="empty">Carregando fornecedores...</div></div></div><h3 class="av-h" style="margin-top:28px">Cadastro manual</h3>'+'<form class="lc opform sup-form"><div class="sup-grid"><label>Nome do fornecedor<input class="f" name="name" maxlength="80" required placeholder="Ex.: Casa Útil Atacado"></label><label>WhatsApp ou e-mail<input class="f" name="contact" maxlength="120" placeholder="(11) 90000-0000"></label><label>Site ou link da loja<input class="f" name="link" maxlength="300" placeholder="https://"></label><label>Categoria<input class="f" name="category" maxlength="60" placeholder="Ex.: Utilidades"></label><label>Prazo de envio (dias)<input class="f" name="lead_days" type="number" min="0" max="365" inputmode="numeric" placeholder="3"></label></div><label>Observações<textarea name="note" maxlength="2000" rows="3" placeholder="Pedido mínimo, forma de pagamento, qualidade…"></textarea></label><button class="btn">Adicionar fornecedor</button></form><div class="list sup-list" id="mysup"></div>';
    var form = m.querySelector('form'), list = m.querySelector('#mysup');
    async function load() { try { var d = await api('/api/my-suppliers'); if (!list.isConnected) return; mine = {}; d.items.forEach(function (x) { mine[x.name] = 1; }); if (typeof drawDir === 'function' && Object.keys(pool).length) drawDir(); list.innerHTML = d.items.map(function (s) { var c = String(s.contact || ''); var wa = c.replace(/\D/g, ''); var cl = c.indexOf('@') > -1 ? '<a href="mailto:' + esc(c) + '">' + esc(c) + '</a>' : (wa.length >= 10 ? '<a href="https://wa.me/' + (wa.length <= 11 ? '55' : '') + wa + '" target="_blank" rel="noopener">' + esc(c) + '</a>' : esc(c)); return '<article class="lc sup-card"><div class="r"><div><strong>' + esc(s.name) + '</strong>' + (s.category ? '<span class="chip">' + esc(s.category) + '</span>' : '') + '</div><button class="btn btn--ghost btn--sm" data-delete="' + esc(s.id) + '">Excluir</button></div><div class="sup-meta">' + (c ? '<span>' + cl + '</span>' : '') + (s.link ? '<span><a href="' + esc(s.link) + '" target="_blank" rel="noopener">Abrir site</a></span>' : '') + (s.lead_days != null ? '<span>Envio em ' + esc(s.lead_days) + ' dia(s)</span>' : '') + '</div>' + (s.note ? '<p class="note-body">' + esc(s.note) + '</p>' : '') + '</article>'; }).join('') || '<div class="empty">Seus fornecedores cadastrados aparecerão aqui.</div>'; } catch (e) { failure(list, e); } }
    var DN = ['Casa e cozinha', 'Fones e áudio', 'Pet shop', 'Beleza', 'Fitness', 'Ferramentas', 'Organização', 'Brinquedos'], dg = m.querySelector('#dg'), dq = m.querySelector('#dq'), dn = m.querySelector('#dn'), mine = {}, pool = {}, curQ = '';
    var LVL = { platinum: 'MercadoLíder Platinum', gold: 'MercadoLíder Gold' };
    dn.innerHTML = '<button type="button" class="on" data-n="">Todos</button>' + DN.map(function (n) { return '<button type="button" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join('');
    function drawDir() {
      var all = Object.keys(pool).map(function (k) { return pool[k]; }).sort(function (a, b) { return b.score - a.score; });
      dg.innerHTML = all.length ? all.map(function (s) { var on = mine[s.nickname]; return '<article class="lc sd2-c"><div class="sd2-t"><b>' + esc(s.nickname) + '</b><span class="chip">' + esc(LVL[s.level] || 'Vendedor') + '</span></div><div class="sd2-m"><span>' + (s.positive * 100).toFixed(1).replace('.', ',') + '% positivas</span><span>' + s.completed.toLocaleString('pt-BR') + ' vendas</span></div><button type="button" class="btn ' + (on ? 'btn--ghost' : '') + '" data-c="' + esc(s.seller_id) + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Conectado' : 'Conectar') + '</button></article>'; }).join('') : '<div class="empty">Nenhum fornecedor encontrado para esta busca.</div>';
    }
    function fetchQ(q) {
      var key = 'sdir:' + q.toLowerCase(), c = null; try { c = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
      if (c) return Promise.resolve(c);
      return api('/api/suppliers?q=' + encodeURIComponent(q)).then(function (d) { var r = d.suppliers || []; try { sessionStorage.setItem(key, JSON.stringify(r)); } catch (e) {} return r; });
    }
    async function loadDir(qs) {
      dg.innerHTML = '<div class="empty">Carregando fornecedores...</div>'; pool = {};
      var res = await Promise.all(qs.map(function (q) { return fetchQ(q).catch(function (e) { return e; }); }));
      if (!dg.isConnected) return;
      var err = null; res.forEach(function (r) { if (r instanceof Error) err = r; else r.forEach(function (s) { pool[s.seller_id] = s; }); });
      if (!Object.keys(pool).length && err) return failure(dg, err);
      drawDir();
    }
    dn.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; dn.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); dq.elements.q.value = ''; loadDir(b.dataset.n ? [b.dataset.n] : DN.slice(0, 4)); };
    dq.onsubmit = function (e) { e.preventDefault(); var q = dq.elements.q.value.trim(); if (q.length < 2) return; dn.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); }); loadDir([q]); };
    dg.onclick = async function (e) { var b = e.target.closest('[data-c]'); if (!b) return; var s = pool[b.dataset.c]; if (!s) return; b.disabled = true; b.textContent = 'Conectando...';
      try { await api('/api/my-suppliers', { name: s.nickname, contact: '', link: 'https://www.mercadolivre.com.br/perfil/' + encodeURIComponent(s.nickname), category: 'Mercado Livre', lead_days: '', note: (LVL[s.level] || 'Vendedor') + ' · ' + (s.positive * 100).toFixed(1) + '% positivas · ' + s.completed + ' vendas' }); mine[s.nickname] = 1; toast('Fornecedor conectado'); drawDir(); await load(); }
      catch (er) { toast(er.message); b.disabled = false; b.textContent = 'Conectar'; } };
    form.onsubmit = async function (e) { e.preventDefault(); var b = form.querySelector('button'); b.disabled = true; try { var f = form.elements; await api('/api/my-suppliers', { name: f.name.value, contact: f.contact.value, link: f.link.value, category: f.category.value, lead_days: f.lead_days.value, note: f.note.value }); form.reset(); toast('Fornecedor adicionado'); await load(); } catch (e) { toast(e.message); } finally { b.disabled = false; } };
    list.onclick = async function (e) { var b = e.target.closest('[data-delete]'); if (!b || !confirm('Excluir este fornecedor?')) return; b.disabled = true; try { await api('/api/my-suppliers/' + b.dataset.delete, undefined, 'DELETE'); await load(); } catch (e) { toast(e.message); b.disabled = false; } }; load().then(function () { loadDir(DN.slice(0, 4)); });
  };
  V.notas = function (m) {
    m.innerHTML = head('Minhas notas') + intro('Guarde observações de pedidos, fornecedores e tarefas. Estas são anotações privadas da operação; não são notas fiscais.') + '<form class="lc opform"><label>Título<input class="f" name="title" maxlength="100" required placeholder="Ex.: conferir embalagem com fornecedor"></label><label>Nota<textarea name="body" maxlength="4000" required rows="4" placeholder="Escreva os detalhes e referências do pedido…"></textarea></label><button class="btn">Salvar nota</button></form><div class="list" id="notes"></div>';
    var form = m.querySelector('form'), list = m.querySelector('#notes');
    async function load() { try { var d = await api('/api/notes'); if (!list.isConnected) return; list.innerHTML = d.items.map(function (n) { return '<article class="lc note-card"><div class="r"><strong>' + esc(n.title) + '</strong><button class="btn btn--ghost btn--sm" data-delete="' + esc(n.id) + '">Excluir</button></div><p class="note-body">' + esc(n.body) + '</p><small class="m">' + date(n.created_at) + '</small></article>'; }).join('') || '<div class="empty">Suas notas salvas aparecerão aqui.</div>'; } catch (e) { failure(list, e); } }
    form.onsubmit = async function (e) { e.preventDefault(); var b = form.querySelector('button'); b.disabled = true; try { await api('/api/notes', { title: form.elements.title.value, body: form.elements.body.value }); form.reset(); toast('Nota salva'); await load(); } catch (e) { toast(e.message); } finally { b.disabled = false; } };
    list.onclick = async function (e) { var b = e.target.closest('[data-delete]'); if (!b || !confirm('Excluir esta nota?')) return; b.disabled = true; try { await api('/api/notes/' + b.dataset.delete, undefined, 'DELETE'); await load(); } catch (e) { toast(e.message); b.disabled = false; } }; load();
  };
  V.planos = function (m) {
    m.innerHTML = head('Um plano para cada fase') + intro('Mesmos recursos de operação. Escolha o limite de catálogo adequado à sua loja. Preços mensais em reais; Pix com renovação por link e cartão com cobrança recorrente.') + '<div class="plan-grid" id="plan-list">Carregando…</div>';
    var list = m.querySelector('#plan-list'); Promise.all([api('/api/plans'), api('/api/me')]).then(function (data) { if (!list.isConnected) return; var current = data[1].subscription, active = !!(current && current.active);
      list.innerHTML = data[0].plans.map(function (p) { return '<article class="plan-card ' + (p.highlight ? 'featured' : '') + '"><span class="badge">' + (active && current.plan === p.id ? 'Seu plano atual' : p.highlight ? 'Mais vendido' : 'Stark') + '</span><h2 class="section-title">' + esc(p.name) + '</h2><p class="m">' + esc(p.tagline) + '</p><div class="price">' + money(p.price_cents / 100) + '<small class="m"> /mês</small></div><ul>' + p.details.filter(function (x, i, a) { return a.indexOf(x) === i && !(i > 0 && /sem limite/i.test(x) && /sem limite/i.test(a[0])); }).map(function (f, i) { return '<li' + (i === 0 ? ' class="cap"' : '') + '>' + esc(f) + '</li>'; }).join('') + '</ul>' + (active ? (current.plan === p.id ? '<button class="btn btn--ghost" type="button" disabled>Plano atual</button>' : '<a class="btn btn--ghost" target="_blank" rel="noopener" href="https://wa.me/5511918270427?text=' + encodeURIComponent('Olá! Quero trocar para o plano ' + p.name + '.') + '">Trocar de plano</a>') : '<a class="btn" href="/comecar/?plano=' + encodeURIComponent(p.id) + '&pagar=1">Escolher ' + esc(p.name) + '</a>') + '</article>'; }).join('') + '<p class="m">Cancele quando quiser. A troca de um plano ativo é feita pelo nosso suporte.</p>';
    }).catch(function (e) { failure(list, e); });
  };

  /* ---------- Integrações ---------- */
  V.integracoes = function (m) {
    var WA = 'https://wa.me/5511918270427?text=';
    var chans = [
      ['Mercado Livre', 'Publique anúncios, receba pedidos e responda perguntas pela sua conta.', '/mercado-livre.png', 'M', true, '#FFE600'],
      ['Shopee', 'Venda os mesmos produtos na Shopee com pedidos no mesmo painel.', '/integracoes-logos/shopee.png', 'S', false, '#EE4D2D'],
      ['Shopify', 'Conecte sua loja Shopify e sincronize catálogo e pedidos.', '/integracoes-logos/shopify.png', 'S', false, '#004C3F'],
      ['Nuvemshop', 'Leve seus produtos para a Nuvemshop e acompanhe as vendas.', '/integracoes-logos/nuvemshop.png', 'N', false, '#1F4FD8'],
      ['Amazon', 'Anuncie na Amazon e centralize a operação na Stark.', '/integracoes-logos/amazon.png', 'A', false, '#232F3E']
    ];
    function card(c, on) {
      var lg = c[2] ? '<img src="' + c[2] + '" alt="' + esc(c[0]) + '" loading="lazy">' : esc(c[3]);
      var st = c[4] ? (on ? '<span class="dot on">Conectado</span>' : '<span class="dot">Disponível</span>') : '<span class="dot">Em liberação</span>';
      var bt = c[4] ? '<a class="btn' + (on ? ' btn--ghost' : ' btn-ml') + '" href="/api/ml/auth">' + (on ? 'Reconectar' : 'Conectar') + '</a>' : '<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + WA + encodeURIComponent('Olá! Quero conectar minha loja ' + c[0] + ' na Stark.') + '">Solicitar conexão</a>';
      return '<div class="integ"><div class="hd"><span class="lg" style="background:' + c[5] + '">' + lg + '</span><div><div class="nm">' + esc(c[0]) + '</div>' + st + '</div></div><p>' + esc(c[1]) + '</p><div class="ft">' + bt + '</div></div>';
    }
    m.innerHTML = head('Integrações') + intro('Conecte os canais onde você vende. A Stark centraliza produtos, pedidos e entregas em um lugar só.') + '<div class="integ-grid" id="ig"></div>';
    function draw(on) { document.getElementById('ig').innerHTML = chans.map(function (c) { return card(c, on); }).join(''); }
    draw(false);
    api('/api/dashboard').then(function (d) { if (m.isConnected) draw(!!d.connected); }).catch(function () {});
  };
};
