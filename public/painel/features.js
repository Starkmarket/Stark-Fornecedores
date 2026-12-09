window.starkFeatures = function (app) {
  'use strict';
  window.starkDd = function (sel, root) {
      var w = sel.parentNode, b = document.createElement('button'), mn = document.createElement('div');
      b.type = 'button'; b.className = 'pf-dd'; mn.className = 'pf-menu'; mn.hidden = true; mn.setAttribute('role', 'listbox');
      sel.style.display = 'none'; sel.after(b); w.appendChild(mn);
      function label() { var o = sel.options[sel.selectedIndex]; b.textContent = o ? o.textContent.replace(/ · em breve$/, '') : ''; }
      function build() { mn.innerHTML = Array.prototype.map.call(sel.options, function (o, i) { var soon = / · em breve$/.test(o.textContent); return '<button type="button" role="option" data-i="' + i + '" class="' + (i === sel.selectedIndex ? 'on' : '') + '"' + (o.disabled ? ' disabled' : '') + '><span>' + esc(o.textContent.replace(/ · em breve$/, '')) + '</span>' + (soon ? '<em>Em breve</em>' : (i === sel.selectedIndex ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '')) + '</button>'; }).join(''); }
      function close() { mn.classList.remove('in'); setTimeout(function () { if (!mn.classList.contains('in')) mn.hidden = true; }, 160); b.setAttribute('aria-expanded', 'false'); }
      b.onclick = function (e) { e.stopPropagation(); if (!mn.hidden && mn.classList.contains('in')) { close(); return; } (root._pop && root._pop(false)); root.querySelectorAll('.pf-menu').forEach(function (x) { x.classList.remove('in'); x.hidden = true; }); build(); mn.hidden = false; requestAnimationFrame(function () { mn.classList.add('in'); }); b.setAttribute('aria-expanded', 'true'); };
      mn.onclick = function (e) { var o = e.target.closest('[data-i]'); if (!o || o.disabled) return; sel.selectedIndex = Number(o.dataset.i); label(); close(); sel.dispatchEvent(new Event('change')); };
      document.addEventListener('click', function f(e) { if (!root.isConnected) { document.removeEventListener('click', f); return; } if (!mn.hidden && !w.contains(e.target)) close(); });
      sel._refresh = label; label();
    };
  var V = app.VIEWS, api = app.api, esc = app.esc, money = app.brl, head = app.head, toast = app.toast;
  var logo = '<img class="ml-logo" src="/mercado-livre-icon.png" alt="Mercado Livre">';
  var intro = function (s) { return '<p class="intro">' + s + '</p>'; };
  var failure = function (el, e) { if (el.isConnected) el.innerHTML = '<div class="empty error">' + esc(e.message) + '</div>'; };
  var date = function (v) { return v ? new Date(v).toLocaleString('pt-BR') : 'Ainda não consultado'; };
  V.fornecedores = function (m) {
    var margin = 30, sort = 'sold', supF = '', data = null, done = {}, tm = null;
    var NICHES = ['Casa e cozinha', 'Fones e áudio', 'Pet shop', 'Beleza', 'Fitness', 'Ferramentas', 'Organização'];
    var LV = { platinum: 'MercadoLíder Platinum', gold: 'MercadoLíder Gold' };
    var CHV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    m.innerHTML = '<div class="mp-top"><div><h1 class="mp-h">Produtos em alta</h1><p class="mp-sub">Pesquise um nicho, filtre e monte o produto com um clique.</p></div></div>' +
      '<form class="pf-bar" id="search"><div class="pf-plat"><img class="pf-pi" src="/mercado-livre-icon.png" alt=""><select id="platsel" aria-label="Plataforma"><option value="ml">Mercado Livre</option><option disabled>Shopee · em breve</option><option disabled>Amazon · em breve</option><option disabled>AliExpress · em breve</option></select>' + CHV + '</div>' +
      '<label class="pf-q"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 21l-4.5-4.5"/></svg><input name="q" minlength="2" maxlength="60" required placeholder="Pesquise um nicho ou produto" aria-label="Nicho ou produto" autocomplete="off"></label><button class="btn pf-go" type="submit">Pesquisar</button></form>' +
      '<div id="sups"></div>' +
      '<div class="pf-tools" id="bar" hidden><span class="pf-cnt" id="cnt"></span><div class="pf-r"><div class="pf-sort"><span>Ordenar</span><select id="sort" aria-label="Ordenar"><option value="sold">Mais vendidos</option><option value="price">Menor preço</option><option value="sup">Melhor fornecedor</option></select>' + CHV + '</div>' +
      '<div class="pf-fw"><button type="button" class="pf-fb" id="fbtn" aria-expanded="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>Filtros<em id="fcn" hidden></em></button>' +
      '<div class="pf-pop" id="flt" role="dialog" aria-label="Filtros" hidden><div class="pf-g"><div class="pf-l">Preço do fornecedor</div><div class="pf-two"><label><span>R$</span><input id="fmin" type="number" inputmode="decimal" min="0" placeholder="Mínimo"></label><label><span>R$</span><input id="fmax" type="number" inputmode="decimal" min="0" placeholder="Máximo"></label></div></div>' +
      '<div class="pf-g"><div class="pf-l">Vendas mínimas</div><div class="pf-seg" id="fsoldw">' + [[0, 'Todas'], [50, '50+'], [200, '200+'], [1000, '1.000+']].map(function (v) { return '<button type="button" data-v="' + v[0] + '" class="' + (v[0] ? '' : 'on') + '">' + v[1] + '</button>'; }).join('') + '</div><input id="fsold" type="hidden" value="0"></div>' +
      '<div class="pf-g"><div class="pf-l">Fornecedor</div><div class="pf-seg" id="flvw">' + [['', 'Todos'], ['gold', 'Gold ou Platinum'], ['platinum', 'Platinum']].map(function (v) { return '<button type="button" data-v="' + v[0] + '" class="' + (v[0] ? '' : 'on') + '">' + v[1] + '</button>'; }).join('') + '</div><input id="flv" type="hidden" value=""></div>' +
      '<div class="pf-g"><div class="pf-l">Sua margem de lucro <b id="mgv">30%</b></div><input id="mg" class="pf-rng" type="range" min="10" max="100" step="5" value="30" aria-label="Margem de lucro"></div>' +
      '<div class="pf-ft"><button type="button" class="pf-clr" id="fclr">Limpar filtros</button><button type="button" class="btn btn--sm" id="fok">Ver resultados</button></div></div></div></div></div>' +
      '<div id="results" class="pm-grid" aria-live="polite"></div>';
    if (document.body.classList.contains('pv')) { m.innerHTML = '<div class="mp-top"><div><h1 class="mp-h">Produtos em alta</h1></div></div><div class="pv-lk"><span class="pv-li"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z"/></svg></span><b>Pesquisa indisponível</b><p>Ative seu plano para pesquisar e montar produtos.</p><a class="btn" href="#planos">Ativar plano</a></div>'; return; }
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
      var fmin = parseFloat(m.querySelector('#fmin').value) || 0, fmax = parseFloat(m.querySelector('#fmax').value) || 1e12, fs = Number(m.querySelector('#fsold').value) || 0, fl = m.querySelector('#flv').value;
      var items = data.items.filter(function (i) { var s = by[String(i.seller.id)]; return (!supF || String(i.seller.id) === supF) && i.price >= fmin && i.price <= fmax && (i.sold_quantity || 0) >= fs && (!fl || (s && (fl === 'platinum' ? s.level === 'platinum' : s.level === 'platinum' || s.level === 'gold'))); }).slice();
      items.sort(function (a, b) { return sort === 'price' ? a.price - b.price : sort === 'sup' ? ((by[String(b.seller.id)] || {}).score || 0) - ((by[String(a.seller.id)] || {}).score || 0) : (b.sold_quantity || 0) - (a.sold_quantity || 0); });
      bar.hidden = !data.items.length; m.querySelector('#cnt').textContent = items.length + (items.length === 1 ? ' produto' : ' produtos'); var fc = (fmin ? 1 : 0) + (fmax < 1e12 ? 1 : 0) + (fs ? 1 : 0) + (fl ? 1 : 0) + (supF ? 1 : 0), fcn = m.querySelector('#fcn'); fcn.hidden = !fc; fcn.textContent = fc;
      results.innerHTML = items.length ? items.map(function (i, k) {
        var s = by[String(i.seller.id)] || null, p = pot(i, s), sale = Math.round(i.price * (1 + margin / 100) * 100) / 100, ok = done[i.id];
        return '<article class="pm-card" style="--i:' + Math.min(k, 12) + '"><div class="pm-img"><img src="' + esc(img(i.thumbnail)) + '" data-fb="' + esc(String(i.thumbnail || '').replace(/^http:/, 'https:')) + '" alt="' + esc(i.title) + '" loading="lazy"><span class="pm-tag p' + (p >= 55 ? 'h' : 'm') + '">' + potLabel(p) + '</span></div>' +
          '<div class="pm-body"><div class="pm-sold">' + sold(i.sold_quantity) + '</div><h3>' + esc(i.title) + '</h3><div class="pm-price">' + money(i.price) + '<small> no fornecedor</small></div>' +
          '<div class="pm-meter" title="' + potLabel(p) + '"><i style="width:' + p + '%"></i></div>' +
          '<div class="pm-sup"><b>' + esc(s ? s.nickname : 'Fornecedor') + '</b>' + (s ? '<span>' + esc(LV[s.level] || 'Vendedor') + ' · ' + (s.positive * 100).toFixed(1).replace('.', ',') + '% positivas</span>' : '') + '</div>' +
          '<div class="pm-calc">Seu preço sugerido <b>' + money(sale) + '</b><span>Lucro bruto de ' + money(sale - i.price) + ' por venda (margem ' + margin + '%)</span></div>' +
          '<div class="pm-act">' + (ok ? '<a class="btn btn--ghost" href="#produtos">Produto montado ✓ Ver em Meus produtos</a>' : '<button class="btn" data-import="' + esc(i.id) + '">Montar produto</button>') + (i.permalink ? '<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + esc(i.permalink) + '">Ver anúncio</a>' : '') + '</div></div></article>';
      }).join('') : '<div class="empty">Nenhum produto com esses filtros. Ajuste ou limpe os filtros.</div>';
      results.querySelectorAll('img[data-fb]').forEach(function (im) { im.onerror = function () { im.onerror = null; im.src = im.dataset.fb; }; });
    }
    async function run(q) {
      q = String(q || '').trim(); if (q.length < 2) return;
      if (document.body.classList.contains('pv')) { form.elements.q.value = q; results.innerHTML = '<div class="pv-lk"><span class="pv-li"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z"/></svg></span><b>Pesquisa indisponível</b><p>A pesquisa de produtos é liberada quando o seu plano estiver ativo. Escolha um plano para buscar os mais vendidos e montar seus produtos.</p><a class="btn" href="#planos">Escolher plano</a></div>'; return; }
      form.elements.q.value = q; supF = ''; skeleton();
      var key = 'pm:' + q.toLowerCase();
      try { var c = sessionStorage.getItem(key); if (c) { var o = JSON.parse(c); if (Date.now() - o.t < 6e5) { data = o.d; draw(); return; } } } catch (e) {}
      try {
        var d = await api('/api/suppliers?q=' + encodeURIComponent(q)); if (!m.contains(results)) return;
        data = d; try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} draw();
      } catch (e) { failure(results, e); }
    }
    m._pop = pop; window.starkDd(m.querySelector('#platsel'), m); window.starkDd(m.querySelector('#sort'), m);
    form.onsubmit = function (e) { e.preventDefault(); run(form.elements.q.value); };
    m.querySelector('#sort').onchange = function () { sort = this.value; draw(); };
    function setMg(v) { v = Math.max(1, Math.min(300, Math.round(Number(v)) || 30)); margin = v; m.querySelector('#mgv').textContent = v + '%'; draw(); }
    m.querySelector('#mg').oninput = function () { setMg(this.value); };
    var flt = m.querySelector('#flt'), fbtn = m.querySelector('#fbtn');
    function pop(v) { if (v) { flt.hidden = false; requestAnimationFrame(function () { flt.classList.add('in'); }); } else { flt.classList.remove('in'); setTimeout(function () { if (!flt.classList.contains('in')) flt.hidden = true; }, 180); } fbtn.setAttribute('aria-expanded', String(!!v)); }
    fbtn.onclick = function (e) { e.stopPropagation(); m.querySelectorAll('.pf-menu').forEach(function (x) { x.classList.remove('in'); setTimeout(function () { x.hidden = true; }, 160); }); pop(flt.hidden || !flt.classList.contains('in')); };
    m.querySelector('#fok').onclick = function () { pop(false); };
    var off = function (e) { if (!m.isConnected) { document.removeEventListener('click', off); document.removeEventListener('keydown', esc3); return; } if (!flt.hidden && !e.target.closest('.pf-fw')) pop(false); };
    var esc3 = function (e) { if (e.key === 'Escape' && !flt.hidden) pop(false); };
    document.addEventListener('click', off); document.addEventListener('keydown', esc3);
    function seg(id, hid) { m.querySelector(id).onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; m.querySelector(hid).value = b.dataset.v; this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); }; }
    seg('#fsoldw', '#fsold'); seg('#flvw', '#flv');
    flt.oninput = function () { draw(); };
    m.querySelector('#fclr').onclick = function () { m.querySelector('#fmin').value = ''; m.querySelector('#fmax').value = ''; m.querySelector('#fsold').value = '0'; m.querySelector('#flv').value = ''; m.querySelectorAll('#fsoldw button,#flvw button').forEach(function (x) { x.classList.toggle('on', x.dataset.v === '0' || x.dataset.v === ''); }); supF = ''; draw(); };
    sups.onclick = function (e) { var b = e.target.closest('[data-sup]'); if (!b) return; supF = supF === b.dataset.sup ? '' : b.dataset.sup; draw(); };
    results.onclick = async function (e) {
      var b = e.target.closest('[data-import]'); if (!b) return; b.disabled = true; b.textContent = 'Montando produto…';
      try { await api('/api/import', { item_id: b.dataset.import, markup_pct: margin }); done[b.dataset.import] = 1; toast('Produto montado com fotos, título e descrição. Revise em Meus produtos.'); draw(); }
      catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Montar produto'; }
    };
    api('/api/me').then(function (d) { var sb = d && d.subscription, ps = sb && sb.active ? sb.plan : '', u = d && d.account && d.account.usage, hd = m.querySelector('.mp-top'); if (hd && u && window.starkLimit) hd.insertAdjacentHTML('afterend', window.starkLimit(u.products, u.max_products, ps)); var n = d && d.account && d.account.niche; run(n || NICHES[0]); }).catch(function () { run(NICHES[0]); });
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
    m.innerHTML = head('Avaliações') + intro('Comentários dos compradores nos seus produtos publicados no Mercado Livre.') + '<div class="list" id="reviews"><div class="empty">Carregando...</div></div>';
    var box = m.querySelector('#reviews');
    var st = function (n) { n = Math.max(0, Math.min(5, n)); return '<span class="stars" aria-label="' + n + ' de 5 estrelas">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>'; };
    api('/api/reviews').then(function (d) { if (!box.isConnected) return;
      box.innerHTML = d.items.length ? d.items.map(function (r) { return '<article class="lc"><div class="r"><strong>' + esc(r.product) + '</strong>' + st(r.stars) + '</div><p class="note-body">' + esc(r.text) + '</p></article>'; }).join('') : '<div class="empty">Nenhuma avaliação com comentário nos seus produtos publicados.</div>';
    }).catch(function (e) { failure(box, e); });
  };
  var SUP = null;
  V['meus-d'] = function (m) { if (!SUP) V.meus(document.createElement('div')); SUP.det(m); };
  V.meus = function (m) {
    var CHV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    var SRC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 21l-4.5-4.5"/></svg>';
    var TRS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';
    var DN = ['Casa e cozinha', 'Fones e áudio', 'Pet shop', 'Beleza', 'Fitness', 'Ferramentas', 'Organização', 'Brinquedos'];
    var LVL = { platinum: 'MercadoLíder Platinum', gold: 'MercadoLíder Gold' };
    var PLAT = [
      ['shopee', 'Shopee', 'shopee.com.br', 'https://shopee.com.br/', 'Marketplace com milhões de vendedores, forte em eletrônicos, moda e casa.'],
      ['aliexpress', 'AliExpress', 'aliexpress.com', 'https://pt.aliexpress.com/', 'Marketplace internacional com grande variedade de produtos e preços baixos.'],
      ['amazon', 'Amazon Brasil', 'amazon.com.br', 'https://www.amazon.com.br/', 'Marketplace com entrega rápida e vendedores de diversas categorias.'],
      ['magalu', 'Magalu', 'magazineluiza.com.br', 'https://www.magazineluiza.com.br/', 'Marketplace nacional de eletrodomésticos, eletrônicos, móveis e mais.'],
      ['shein', 'Shein', 'shein.com.br', 'https://br.shein.com/', 'Moda feminina, masculina e infantil, acessórios e casa.']
    ];
    var FLAG = '<svg class="sr-fl" viewBox="0 0 24 17" width="20" height="14" aria-label="Brasil" role="img"><rect width="24" height="17" rx="2.5" fill="#009C3B"/><path d="M12 2.2L21.2 8.5 12 14.8 2.8 8.5z" fill="#FFDF00"/><circle cx="12" cy="8.5" r="3.6" fill="#002776"/></svg>';
    function fav(d) { return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(d) + '&sz=64'; }
    var NAT = [
      ['Sacoleiras Atacadão', 'Moda', 'Roupas, bonés, jeans, moletons e perfumes. Tem opção gratuita e opção paga.', 'sacoleiras atacadao', 1, 'https://sacoleirasatacadao.com.br/'],
      ['Atacadão dos Cosméticos', 'Beleza', 'Maquiagem, cabelo e cuidados pessoais, mais de 3.000 produtos. Aprovação pelo WhatsApp.', 'atacadao dos cosmeticos', 1, 'https://www.atacadaodoscosmeticos.net.br/'],
      ['Drop Make', 'Beleza', 'Maquiagem e cosméticos em dropshipping.', 'drop make', 0, 'https://dropmakeoficial.com.br/'],
      ['Sinta Paris', 'Beleza', 'Perfumes contratipos, mais de 1.500 fragrâncias, sem pedido mínimo.', '', 0, ''],
      ['Cem Tecnologia (C7 Drop)', 'Eletrônicos', 'Eletrônicos, games, informática e brinquedos, sem taxa mensal.', 'c7 drop cem tecnologia', 0, 'https://cemstoretec.com.br/'],
      ['Inova Atacadista', 'Eletrônicos', 'Fones, cabos, carregadores, caixas de som e smartwatches. Despacho em até 48 horas.', 'inova atacadista', 0, 'https://www.inovaatacado.com.br/'],
      ['Hayamax', 'Eletrônicos', 'Informática, gamer, áudio, ferramentas e instrumentos. Modelo pré-pago, exige CNPJ. Confirme se opera por dropshipping ou crossdocking.', 'hayamax', 0, 'https://hayamax.com.br/dropshipping'],
      ['Hayonik', 'Eletrônicos', 'Áudio profissional, energia e acessórios técnicos, de Londrina, PR.', '', 0, 'https://hayonik.com.br/'],
      ['Mirão Distribuidora', 'Eletrônicos', 'Informática, eletrônicos e utensílios, desde 1977, em São Paulo.', 'mirao distribuidora', 0, 'https://www.mirao.com.br/'],
      ['All Nations', 'Eletrônicos', 'Informática, eletrônicos e segurança eletrônica, com centros no ES e SC.', '', 0, ''],
      ['Macro Distribuidora', 'Eletrônicos', 'Informática, periféricos e variedades, forte no Centro-Oeste.', '', 0, ''],
      ['Capas no Atacado', 'Acessórios', 'Capinhas, películas, cabos, carregadores e fones.', 'capas no atacado', 0, 'https://www.capinhasnoatacado.com.br/'],
      ['Vivo na 25', 'Acessórios', 'Acessórios de celular no atacado online.', '', 0, 'https://vivona25.com.br/'],
      ['Relógio Store', 'Acessórios', 'Relógios masculinos, femininos e infantis. Pedido mínimo de R$ 300.', '', 0, 'https://www.relogiostore.com.br/'],
      ['Relógios no Atacado', 'Acessórios', 'Relógios masculinos e femininos no atacado.', '', 0, 'https://www.relogiosnoatacado.com/'],
      ['Empório Bags', 'Acessórios', 'Bolsas femininas, com estoque próprio.', '', 0, 'https://emporiobags.com.br/'],
      ['Imagem Folheados', 'Joias', 'Semijoias e folheados. Confirme se o programa de dropshipping está ativo.', 'imagem folheados', 0, 'https://www.imagemfolheados.com.br/'],
      ['LuxJoias', 'Joias', 'Semijoias, prata e ouro 18k. Acesso ao preço de fábrica por assinatura.', '', 0, 'https://www.luxjoias.com/dropshipping-revenda-i-47.html'],
      ['Kaisan', 'Moda', 'Moda fitness, praia, lingerie e pijamas. Fábrica em Nova Friburgo, RJ.', 'kaisan moda fitness', 0, 'https://www.kaisan.com.br/'],
      ['Racy Modas', 'Moda', 'Moda fitness e feminina, de fábrica própria desde 2012.', '', 0, 'https://www.racymodas.com.br/'],
      ['Litoral Moda Íntima', 'Moda', 'Lingerie e moda íntima.', '', 0, 'https://www.litoralmodaintima.com.br/'],
      ['Sua Fábrica', 'Moda', 'Camisetas, camisas, calças e alfaiataria.', '', 0, 'https://suafabrica.com.br/'],
      ['Xtreme Atacado', 'Moda', 'Streetwear, surfwear e moda jovem masculina.', '', 0, ''],
      ['Grandes Grifes', 'Moda', 'Moda de grife, mais de 7.000 produtos. Loja liberada em 10 a 15 dias.', '', 0, 'https://www.grandesgrifes.com.br/'],
      ['Importados de Grife', 'Moda', 'Moda, acessórios e perfumes importados, sem CNPJ nem pedido mínimo.', '', 0, ''],
      ['Loja Rosa Tropical', 'Moda', 'Moda praia em dropshipping, com taxa de adesão.', '', 0, ''],
      ['Mix Barato', 'Calçados', 'Tênis e calçados casuais de Nova Serrana, MG. Mínimo de 6 pares.', 'mix barato nova serrana', 0, 'https://mixbarato.net.br/'],
      ['Atacado Barato', 'Calçados', 'Calçados e vestuário esportivo de Nova Serrana, MG.', '', 0, 'https://www.atacadobarato.com/'],
      ['Revenda de Calçados', 'Calçados', 'Calçados femininos e bolsas, enviados de Jaú, SP. Aceita etiqueta de marketplace.', '', 0, 'https://www.revendadecalcados.com.br/'],
      ['Atacado Rick', 'Calçados', 'Tênis femininos, masculinos e infantis e chuteiras.', '', 0, 'https://atacadorick.com/dropshipping/'],
      ['Mais Que Distribuidora', 'Pet e infantil', 'Casa, cama, mesa, banho, bebê e pet, mais de 4.000 produtos. Sem pedido mínimo.', 'mais que distribuidora', 0, 'https://maisquedistribuidora.com.br/'],
      ['Dropa Kids', 'Pet e infantil', 'Roupas infantis em dropshipping.', '', 0, 'https://dropakids.com.br/'],
      ['Luppet Shop', 'Pet e infantil', 'Camas, tocas e arranhadores para pets, com personalização.', '', 0, ''],
      ['Gazin', 'Casa', 'Móveis, eletrodomésticos e eletrônicos. Programa por comissão, exige CNPJ.', 'gazin dropshipping', 0, 'https://www.gazinatacado.com.br/'],
      ['Drop de Casa', 'Casa', 'Móveis e decoração, mais de 600 produtos, de Mirassol, SP.', 'drop de casa', 0, ''],
      ['Lojão do MDF', 'Casa', 'Decoração, caixas, nichos e brindes em MDF.', 'lojao do mdf', 0, 'https://www.lojaodomdf.com.br/'],
      ['Loja Dinka', 'Personalizados', 'Roupas, presentes, decoração e produtos personalizados. Prazo de produção maior.', '', 0, 'https://dinka.com.br/'],
      ['Dimona Camisetas', 'Personalizados', 'Camisetas e produtos personalizados sob demanda.', '', 0, 'https://www.camisadimona.com.br/'],
      ['BioVittas', 'Saúde', 'Suplementos encapsulados e produtos naturais. Venda regulada pela ANVISA.', '', 0, 'https://www.biovittas.com.br/'],
      ['Santíssima Mãe', 'Religiosos', 'Artigos religiosos católicos, de Aparecida, SP.', '', 0, 'https://www.santissimamae.com/'],
      ['Alpha Star Imports', 'Variedades', 'Eletrônicos, utilidades, beleza e variedades, de São Paulo.', '', 0, 'https://www.alphastarimports.com.br/'],
      ['DSLite', 'Plataformas', 'Hub com fornecedores de vários nichos. Integra por API, XML e planilha, e com Bling, Tiny e Anymarket. Assinatura mensal.', '', 0, 'https://dslite.com.br/'],
      ['Dropify', 'Plataformas', 'Distribuidora e plataforma de marcas nacionais, com frete e etiquetas de marketplace. Exige CNPJ.', '', 0, 'https://dropify.com.br/'],
      ['Drop Nacional', 'Plataformas', 'Conecta lojistas a fornecedores brasileiros. Integra com a Nuvemshop.', '', 0, 'https://dropnacional.com.br/'],
      ['Drophar', 'Plataformas', 'Moda, beleza, fitness, casa, pet e eletrônicos. Exige CNPJ ativo.', '', 0, 'https://drophar.com.br/'],
      ['Feira da Madrugada', 'Moda', 'Moda, papelaria e decoração. Frete grátis acima de certos valores.', '', 0, 'https://www.feiradamadrugadasp.com.br/'],
      ['Five Imports', 'Eletrônicos', 'Eletrônicos, acessórios de celular, saúde e beleza em dropshipping.', '', 0, 'https://www.fiveimportsdropshipping.com.br/'],
      ['Printful', 'Personalizados', 'Produtos personalizados sob demanda, como camisetas, moletons e canecas, sem estoque.', '', 0, 'https://www.printful.com/br'],
      ['Seu Armazém Drop', 'Plataformas', 'Automatiza a importação de produtos e pedidos de fornecedores nacionais.', '', 0, 'https://www.nuvemshop.com.br/loja-aplicativos-nuvem/seu-armazem-drop'],
      ['B2 Drop', 'Plataformas', 'Dropshipping nacional com importação automática de produtos e pedidos.', '', 0, 'https://www.nuvemshop.com.br/loja-aplicativos-nuvem/b2-drop-dropshipping-nacional'],
      ['OneDrop', 'Plataformas', 'Fornecedores nacionais com nota fiscal, focado em marketplaces.', '', 0, 'https://onedrop.com.br/']
    ];
    var CATS = (function () { var c = {}; NAT.forEach(function (s) { c[s[1]] = 1; }); return Object.keys(c).sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); }); })();
    var MLQ = { 'Moda': 'roupas femininas', 'Beleza': 'cosméticos', 'Eletrônicos': 'fones bluetooth', 'Casa': 'casa e cozinha', 'Pet e infantil': 'pet shop', 'Calçados': 'tênis', 'Acessórios': 'acessórios celular', 'Joias': 'semijoias', 'Saúde': 'suplementos', 'Religiosos': 'artigos religiosos', 'Variedades': 'utilidades domésticas', 'Personalizados': 'produtos personalizados', 'Plataformas': 'utilidades domésticas' };
    var items = [], mine = {}, pool = {}, tab = 'l', cat = '', q = '', so = 'new', dnich = '';
    m.innerHTML = '<div class="mp-top"><div><h1 class="mp-h">Meus fornecedores</h1><p class="mp-sub">Guarde quem vende para você e encontre novos fornecedores.</p></div><button class="btn" id="sp-new" type="button">Adicionar</button></div>' +
      '<div class="sp-add" id="sp-add"><div class="sp-in"><form id="sp-f" class="sp-form"><div class="sp-g"><label>Nome<input class="f" name="name" maxlength="80" required placeholder="Ex.: Casa Útil Atacado"></label><label>WhatsApp ou e-mail<input class="f" name="contact" maxlength="120" placeholder="(11) 90000-0000"></label><label>Site ou link<input class="f" name="link" maxlength="300" placeholder="https://"></label></div>' +
      '<button type="button" class="sp-more" id="sp-mb" aria-expanded="false">Mais detalhes' + CHV + '</button><div class="sp-ext" id="sp-ex"><div class="sp-in"><div class="sp-g"><label>Categoria<input class="f" name="category" maxlength="60" placeholder="Ex.: Utilidades"></label><label>Prazo de envio (dias)<input class="f" name="lead_days" type="number" min="0" max="365" inputmode="numeric" placeholder="3"></label></div><label>Observações<textarea name="note" maxlength="2000" rows="2" placeholder="Pedido mínimo, pagamento, qualidade…"></textarea></label></div></div>' +
      '<div class="sp-act"><button type="button" class="btn btn--ghost" id="sp-cx">Cancelar</button><button class="btn" type="submit">Salvar fornecedor</button></div></form></div></div>' +
      '<div class="sp-tabs" role="tablist"><button type="button" role="tab" class="on" data-t="l">Minha lista<em id="sp-n">0</em></button><button type="button" role="tab" data-t="d">Descobrir</button><i class="sp-ind" id="sp-ind"></i></div>' +
      '<div id="sp-pl">' +
      '<div class="pf-bar mp-bar"><label class="pf-q">' + SRC + '<input id="sp-q" type="search" placeholder="Buscar na sua lista" aria-label="Buscar na sua lista" autocomplete="off"></label>' +
      '<div class="pf-plat mp-st"><select id="sp-c" aria-label="Categoria"><option value="">Todas as categorias</option></select>' + CHV + '</div>' +
      '<div class="pf-sort"><span>Ordenar</span><select id="sp-o" aria-label="Ordenar"><option value="new">Mais recentes</option><option value="az">Nome A–Z</option><option value="lead">Menor prazo</option></select>' + CHV + '</div></div>' +
      '<div id="sp-list" class="mp-list"><div class="empty">Carregando...</div></div></div>' +
      '<div id="sp-pd" hidden><div class="pf-bar mp-bar"><label class="pf-q">' + SRC + '<input id="sp-dq" type="search" maxlength="60" placeholder="Buscar fornecedor ou nicho" aria-label="Buscar fornecedor" autocomplete="off"></label>' +
      '<div class="pf-plat mp-st"><select id="sp-dn" aria-label="Categoria"><option value="">Todas as categorias</option>' + CATS.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('') + '</select>' + CHV + '</div>' +
      '<div class="pf-sort"><span>Origem</span><select id="sp-do" aria-label="Origem"><option value="">Todas</option><option value="n">Nacionais</option><option value="m">Mercado Livre</option>'+PLAT.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('')+'</select>' + CHV + '</div></div>' +
      '<div class="sr-chips sr-or" id="sp-or"></div><div class="sr-chips" id="sp-ch"></div>' +
      '<section id="sp-sn"><h3 class="sp-h">'+FLAG+' Fornecedores nacionais <em id="sp-nc"></em></h3><p class="sp-hint">Toque num fornecedor para abrir e configurar.</p><div id="sp-sg" class="sr-l"></div></section>' +
      '<section id="sp-sm"><h3 class="sp-h">Vendedores do Mercado Livre <em id="sp-mc"></em></h3><p class="sp-hint">Só vendedores verificados: MercadoLíder, 95%+ de avaliações positivas e 500+ vendas.</p><div id="sp-dg" class="sr-l"></div></section>' +
      '<section id="sp-sp"><h3 class="sp-h">Marketplaces <em id="sp-pc"></em></h3><p class="sp-hint">Pesquise produtos e vendedores direto no site de cada plataforma.</p><div id="sp-pg" class="sr-l"></div></section></div>';
    var list = m.querySelector('#sp-list'), dg = m.querySelector('#sp-dg'), sg = m.querySelector('#sp-sg'), add = m.querySelector('#sp-add'), form = m.querySelector('#sp-f'), tabs = m.querySelector('.sp-tabs'), ind = m.querySelector('#sp-ind');
    ['#sp-c', '#sp-o', '#sp-dn', '#sp-do'].forEach(function (s) { window.starkDd(m.querySelector(s), m); });
    function moveInd() { var b = tabs.querySelector('.on'); if (b) { ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)'; } }
    function setAdd(o) { add.classList.toggle('open', o); if (o) setTimeout(function () { form.elements.name.focus(); }, 250); }
    m.querySelector('#sp-new').onclick = function () { if (tab !== 'l') showTab('l'); setAdd(!add.classList.contains('open')); };
    m.querySelector('#sp-cx').onclick = function () { setAdd(false); };
    m.querySelector('#sp-mb').onclick = function () { var ex = m.querySelector('#sp-ex'), o = !ex.classList.contains('open'); ex.classList.toggle('open', o); this.setAttribute('aria-expanded', o); };
    function showTab(t) { tab = t; tabs.querySelectorAll('[data-t]').forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); }); m.querySelector('#sp-pl').hidden = t !== 'l'; m.querySelector('#sp-pd').hidden = t !== 'd'; moveInd(); if (t === 'd') { drawNat(); if (!dg.dataset.ok) { dg.dataset.ok = 1; mlRun(); } } }
    tabs.onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) showTab(b.dataset.t); };
    setTimeout(moveInd, 60); window.addEventListener('resize', moveInd);
    function link(c) { var wa = String(c).replace(/\D/g, ''); return c.indexOf('@') > -1 ? 'mailto:' + c : (wa.length >= 10 ? 'https://wa.me/' + (wa.length <= 11 ? '55' : '') + wa : ''); }
    function draw() {
      var cats = {}; items.forEach(function (s) { if (s.category) cats[s.category] = 1; });
      var sc = m.querySelector('#sp-c'); sc.innerHTML = '<option value="">Todas as categorias</option>' + Object.keys(cats).sort().map(function (c) { return '<option>' + esc(c) + '</option>'; }).join(''); if (!cats[cat]) cat = ''; sc.value = cat; if (sc._refresh) sc._refresh();
      m.querySelector('#sp-n').textContent = items.length;
      var f = items.filter(function (s) { return (!cat || s.category === cat) && (!q || (s.name + ' ' + (s.note || '') + ' ' + (s.category || '')).toLowerCase().indexOf(q) > -1); });
      f.sort(function (a, b) { return so === 'az' ? a.name.localeCompare(b.name, 'pt-BR') : so === 'lead' ? (a.lead_days == null ? 999 : a.lead_days) - (b.lead_days == null ? 999 : b.lead_days) : 0; });
      list.innerHTML = f.length ? f.map(function (s, i) {
        var c = String(s.contact || ''), h = link(c);
        return '<article class="sp-c" style="animation-delay:' + Math.min(i, 8) * 40 + 'ms">' + srAv(s.name, s.link) + '<div class="sp-bd"><div class="sp-t"><b>' + esc(s.name) + '</b>' + (s.category ? '<span class="chip">' + esc(s.category) + '</span>' : '') + '</div><div class="sp-m">' + (s.lead_days != null ? '<span>Envio em ' + esc(s.lead_days) + (s.lead_days == 1 ? ' dia' : ' dias') + '</span>' : '') + (c && !h ? '<span>' + esc(c) + '</span>' : '') + (c && h ? '<a href="' + esc(h) + '" target="_blank" rel="noopener">' + esc(c) + '</a>' : '') + (s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener">Abrir loja</a>' : '') + '</div>' + (s.note ? '<p class="sp-nt">' + esc(s.note) + '</p>' : '') + '</div><button class="sp-x" type="button" data-d="' + esc(s.id) + '" aria-label="Excluir ' + esc(s.name) + '">' + TRS + '<span>Excluir?</span></button></article>';
      }).join('') : '<div class="mp-empty"><b>' + (items.length ? 'Nada encontrado' : 'Sua lista está vazia') + '</b><p>' + (items.length ? 'Tente outra busca ou categoria.' : 'Adicione um fornecedor ou conecte um verificado na aba Descobrir.') + '</p>' + (items.length ? '' : '<button class="btn" type="button" id="sp-e">Adicionar fornecedor</button>') + '</div>';
      var eb = list.querySelector('#sp-e'); if (eb) eb.onclick = function () { setAdd(true); };
    }
    async function load() { try { var d = await api('/api/my-suppliers'); if (!list.isConnected) return; items = d.items || []; mine = {}; items.forEach(function (x) { mine[x.name] = 1; }); draw(); if (Object.keys(pool).length) drawDir(); drawNat(); } catch (e) { failure(list, e); } }
    m.querySelector('#sp-q').oninput = function () { q = this.value.trim().toLowerCase(); draw(); };
    m.querySelector('#sp-c').onchange = function () { cat = this.value; draw(); };
    m.querySelector('#sp-o').onchange = function () { so = this.value; draw(); };
    list.onclick = async function (e) { var b = e.target.closest('[data-d]'); if (!b) return;
      if (!b.classList.contains('ask')) { list.querySelectorAll('.sp-x.ask').forEach(function (x) { x.classList.remove('ask'); }); b.classList.add('ask'); setTimeout(function () { b.classList.remove('ask'); }, 3500); return; }
      b.disabled = true; try { await api('/api/my-suppliers/' + b.dataset.d, undefined, 'DELETE'); toast('Fornecedor removido'); await load(); } catch (er) { toast(er.message); b.disabled = false; } };
    form.onsubmit = async function (e) { e.preventDefault(); var b = form.querySelector('[type=submit]'); b.disabled = true; try { var f = form.elements; await api('/api/my-suppliers', { name: f.name.value, contact: f.contact.value, link: f.link.value, category: f.category.value, lead_days: f.lead_days.value, note: f.note.value }); form.reset(); setAdd(false); toast('Fornecedor adicionado'); await load(); } catch (er) { toast(er.message); } finally { b.disabled = false; } };
    function dom(u) { try { var x = new URL(u), h = x.hostname.replace(/^www\./, ''); return /instagram|facebook|wa\.me|whatsapp|nuvemshop|virtuz/.test(h) ? '' : x.origin; } catch (e) { return ''; } }
    function lgSrc(o, i) { var h = o.replace(/^https?:\/\/(www\.)?/, ''); return ['/api/logo?v=4&d=' + encodeURIComponent(h), 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=256', o + '/favicon.ico', 'https://icons.duckduckgo.com/ip3/' + h + '.ico'][i] || ''; }
    function lgImg(o) { return '<img src="' + esc(lgSrc(o, 0)) + '" alt="" decoding="async" referrerpolicy="no-referrer" data-lg="f" data-o="' + esc(o) + '" data-i="0">'; }
    function lgBlank(im) { try { var c = document.createElement('canvas'); c.width = c.height = 24; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 24, 24); var d = x.getImageData(0, 0, 24, 24).data, op = 0, lt = 0, dk = 0; for (var k = 0; k < d.length; k += 4) { if (d[k + 3] < 40) continue; op++; var l = (d[k] + d[k + 1] + d[k + 2]) / 3; if (l > 235) lt++; else dk++; } if (op < 14) return 'b'; if (!dk) return d.length / 4 === op ? 'b' : 'l'; return ''; } catch (e) { return ''; } }
    function srAv(n, url, logo, big) { var o = dom(url || ''); if (!logo && !o) return ''; return '<i class="sr-av' + (big ? ' big' : '') + '">' + (logo ? '<img src="' + esc(logo) + '" alt="" decoding="async" referrerpolicy="no-referrer" data-lg="p">' : lgImg(o)) + '</i>'; }
    function lgFix(e) { var im = e.target; if (!im || im.tagName !== 'IMG' || !im.dataset.lg) return; var tiny = e.type !== 'error' && im.naturalWidth < 40, bl = '';
      if (e.type !== 'error' && !tiny && im.dataset.lg !== 'x') { bl = lgBlank(im); if (bl === 'l') { (im.closest('.sr-av') || im).classList.add('lt'); return; } if (bl !== 'b') return; }
      if (im.dataset.lg === 'x') { if (e.type === 'error') (im.closest('.sr-av') || im).remove(); return; }
      if (im.dataset.lg === 'f') { if (tiny && !im.dataset.k) im.dataset.k = im.currentSrc || im.src; var n = (+im.dataset.i || 0) + 1, nx = lgSrc(im.dataset.o, n); if (nx) { im.dataset.i = n; im.src = nx; return; } if (im.dataset.k && im.dataset.k !== im.src) { im.dataset.lg = 'x'; im.src = im.dataset.k; return; } if (tiny) return; }
      (im.closest('.sr-av') || im).remove(); }
    var PG = 8, shN = PG, shM = PG, keyN = '';
    function chips(c) { var ch = m.querySelector('#sp-ch'); ch.innerHTML = ['Todas categorias'].concat(CATS).map(function (n) { var v = n === 'Todas categorias' ? '' : n; return '<button type="button" class="sr-chip' + (v === c ? ' on' : '') + '" data-v="' + esc(v) + '">' + esc(n) + '</button>'; }).join(''); }
    function natRow(x, j) { var s = x.s, on = mine[s[0]]; return '<article class="sr" tabindex="0" data-i="' + x.i + '" style="animation-delay:' + Math.min(j, 8) * 30 + 'ms">' + srAv(s[0], s[5]) + '<div class="sr-b"><div class="sr-n"><b>' + esc(s[0]) + '</b>' + FLAG + '<span class="sr-c">' + esc(s[1]) + '</span>' + (s[4] ? '<span class="sr-ml">Mercado Livre</span>' : '') + '</div><p>' + esc(s[2]) + '</p></div><div class="sr-x"><button type="button" class="sr-btn' + (on ? ' on' : '') + '" data-n="' + x.i + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Na lista' : 'Configurar') + '</button></div></article>'; }
    function origins(o) { var L = [['', 'Todas', ''], ['n', 'Nacionais', FLAG], ['m', 'Mercado Livre', lgImg('https://www.mercadolivre.com.br')]].concat(PLAT.map(function (x) { return [x[0], x[1], lgImg('https://' + x[2])]; })); m.querySelector('#sp-or').innerHTML = L.map(function (x) { return '<button type="button" class="sr-chip sr-og' + (x[0] === o ? ' on' : '') + '" data-o="' + x[0] + '">' + x[2] + '<span>' + esc(x[1]) + '</span></button>'; }).join(''); }
    function drawPlat(o) { var f = PLAT.filter(function (x) { return !o || x[0] === o; }), pg = m.querySelector('#sp-pg'); m.querySelector('#sp-pc').textContent = f.length; pg.innerHTML = f.map(function (x, j) { return '<article class="sr sr-pl" style="animation-delay:' + j * 30 + 'ms"><i class="sr-av">' + lgImg('https://' + x[2]) + '</i><div class="sr-b"><div class="sr-n"><b>' + esc(x[1]) + '</b><span class="sr-c">Marketplace</span></div><p>' + esc(x[4]) + '</p></div><div class="sr-x"><a class="sr-btn" href="' + esc(x[3]) + '" target="_blank" rel="noopener noreferrer">Abrir site</a></div></article>'; }).join(''); }
    function drawNat() {
      var q = m.querySelector('#sp-dq').value.trim().toLowerCase(), c = m.querySelector('#sp-dn').value, w = q.split(/\s+/).filter(Boolean), o = m.querySelector('#sp-do').value;
      var isP = PLAT.some(function (x) { return x[0] === o; }); m.querySelector('#sp-sn').hidden = !(o === '' || o === 'n'); m.querySelector('#sp-sm').hidden = !(o === '' || o === 'm'); m.querySelector('#sp-sp').hidden = !(o === '' || isP); m.querySelector('#sp-ch').hidden = !(o === '' || o === 'n'); origins(o); drawPlat(o); chips(c);
      var f = NAT.map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { var h = (x.s[0] + ' ' + x.s[1] + ' ' + x.s[2]).toLowerCase(); return (!c || x.s[1] === c) && w.every(function (t) { return h.indexOf(t) > -1; }); });
      var k = q + '|' + c; if (k !== keyN) { keyN = k; shN = PG; }
      m.querySelector('#sp-nc').textContent = f.length;
      sg.innerHTML = f.length ? f.slice(0, shN).map(natRow).join('') + (f.length > shN ? '<button type="button" class="sr-more" data-more="n">Mostrar mais <em>' + Math.min(PG, f.length - shN) + '</em> · ' + (f.length - shN) + ' restantes</button>' : '') : '<div class="mp-empty"><b>Nenhum fornecedor encontrado</b><p>Tente outra busca ou categoria.</p></div>';
    }
    function entity(key) {
      var k = key.charAt(0), id = key.slice(1);
      if (k === 'n') { var n = NAT[+id]; if (!n) return null; return { name: n[0], cat: n[1], desc: n[2], url: n[5] || '', o: dom(n[5] || ''), flag: true, ml: !!n[4], link: n[5] || 'https://lista.mercadolivre.com.br/' + encodeURIComponent(n[0].replace(/\s*\(.*\)/, '').replace(/\s+/g, '-').toLowerCase()), note: n[2], origin: 'Fornecedor nacional' }; }
      if (k === 'm') { var s = null; try { s = JSON.parse(sessionStorage.getItem('sml:' + id)); } catch (e) {} if (!s) return null; var pr = 'https://www.mercadolivre.com.br/perfil/' + encodeURIComponent(s.nickname); return { name: s.nickname, cat: 'Mercado Livre', desc: (LVL[s.level] || 'Vendedor verificado') + ' do Mercado Livre.', url: pr, o: '', logo: s.logo, stats: [[(s.positive * 100).toFixed(1).replace('.', ',') + '%', 'Avaliações positivas'], [s.completed.toLocaleString('pt-BR'), 'Vendas concluídas'], [LVL[s.level] || 'Verificado', 'Reputação']], link: pr, note: (LVL[s.level] || 'Vendedor') + ' · ' + (s.positive * 100).toFixed(1) + '% positivas · ' + s.completed + ' vendas', origin: 'Mercado Livre' }; }
      return null;
    }
    function det(box) {
      var key = (location.hash || '').replace(/^#meus-/, ''), e = entity(key), tb = 'cfg', rec = null, ready = false, auto = { state: e && e.o ? 'load' : 'none', contact: '', lead: null };
      if (!e) { box.innerHTML = '<a class="ip-back" href="#meus">‹ Meus fornecedores</a><div class="mp-empty"><b>Fornecedor não encontrado</b><p>Volte para a lista e escolha de novo.</p></div>'; return; }
      var tile = function (z) { var inner = e.logo ? '<img src="' + esc(e.logo) + '" alt="" decoding="async" referrerpolicy="no-referrer" data-lg="p">' : e.o ? lgImg(e.o) : ''; return '<span class="ip-lg sd-lg" style="width:' + z + 'px;height:' + z + 'px;background:#fff;border:1px solid var(--line)">' + inner + '</span>'; };
      function render() {
        var on = !!rec, st = on ? 'Na sua lista' : 'Disponível';
        var ac = rec ? { contact: rec.contact || '', lead: rec.lead_days } : auto.state === 'ok' ? { contact: auto.contact, lead: auto.lead } : { contact: '', lead: null };
        var cl = function (v) { return /^\d{10,15}$/.test(v) ? '+' + v.replace(/^(\d{2})(\d{2})(\d{4,5})(\d{4})$/, '$1 ($2) $3-$4') : v; };
        var row = function (ic, lb, v, miss) { return '<div class="sd-ar"><span class="sd-ai">' + ic + '</span><div><small>' + lb + '</small><b' + (v ? '' : ' class="mut"') + '>' + (v ? esc(v) : miss) + '</b></div></div>'; };
        var load = auto.state === 'load', miss = load ? 'Buscando no site...' : 'Não encontrado no site';
        var IC = { w: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v9H9l-4 3V6z"/></svg>', t: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/></svg>', l: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>' };
        var form = '<div class="ap2-box sd-fm' + (load ? ' ld' : '') + '"><div class="sd-ar-l">' + row(IC.w, 'Contato do fornecedor', cl(ac.contact), miss) + row(IC.t, 'Prazo de envio', ac.lead != null && ac.lead !== '' ? 'até ' + ac.lead + (+ac.lead === 1 ? ' dia' : ' dias') : '', load ? 'Buscando no site...' : 'Não informado no site') + row(IC.l, 'Status', on ? 'Na sua lista' : 'Pronto para adicionar', '') + '</div>' +
                    '<details class="sd-ed"><summary>Ajustar manualmente</summary><div class="sr-f"><label><span>WhatsApp ou e-mail</span><input name="contact" maxlength="120" placeholder="(11) 99999-0000" autocomplete="off" value="' + esc(ac.contact) + '"></label><label><span>Prazo (dias)</span><input name="lead" type="number" min="0" max="365" inputmode="numeric" placeholder="Ex.: 3" value="' + esc(ac.lead != null ? ac.lead : '') + '"></label><label class="sd-w"><span>Observação (opcional)</span><input name="note" maxlength="300" placeholder="Ex.: pedido mínimo, forma de pagamento" value="' + esc(rec ? (rec.note === e.note ? '' : rec.note || '') : '') + '"></label></div></details></div>';
        var stats = e.stats ? '<dl class="ip-kv">' + e.stats.map(function (x) { return '<div><dt>' + esc(x[1]) + '</dt><dd>' + esc(x[0]) + '</dd></div>'; }).join('') + '</dl>' : '';
        var chip = function (t) { return '<span class="ap2-chip">' + esc(t) + '</span>'; };
        var steps = ['Toque em Adicionar fornecedor.', 'A Stark lê o site do fornecedor e encontra contato e prazo sozinha.', 'Pronto: ele fica na sua lista com os dados salvos.'];
        var perms = '<h2 class="ip-h2">O que a Stark lê</h2><div class="ap2-box">' + [['Contato', 'Leitura', 'WhatsApp ou e-mail público no site do fornecedor.'], ['Prazo de envio', 'Leitura', 'Prazo informado na página do fornecedor, quando existe.'], ['Logo', 'Leitura', 'Logotipo oficial do site, para identificar o fornecedor.']].map(function (x) { return '<div class="ap2-row"><div><b>' + x[0] + '</b><small>' + x[2] + '</small></div>' + chip(x[1]) + '</div>'; }).join('') + '</div>';
        var USES = [['Contato rápido', 'fale com o fornecedor direto da sua lista.'], ['Prazo no controle', 'saiba em quantos dias ele envia antes de prometer ao cliente.'], ['Tudo num lugar', 'compare fornecedores nacionais e do Mercado Livre sem abrir várias abas.']];
        var uses = '<h2 class="ip-h2">Casos de uso</h2><ul class="ap2-uses">' + USES.map(function (u) { return '<li><b>' + u[0] + ':</b> ' + u[1] + '</li>'; }).join('') + '</ul>';
        var foot = '<div class="ap2-foot"><div><small>Origem</small>' + (e.url ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener noreferrer">' + esc(e.name) + ' ↗</a>' : '<b>' + esc(e.origin) + '</b>') + '</div><div><small>Suporte</small><a href="' + WA + encodeURIComponent('Olá! Preciso de ajuda com o fornecedor ' + e.name + '.') + '" target="_blank" rel="noopener">WhatsApp da Stark ↗</a></div></div>';
        var acct = on ? '<dl class="ip-kv"><div><dt>Fornecedor</dt><dd>' + esc(e.name) + '</dd></div><div><dt>Situação</dt><dd>Na sua lista</dd></div><div><dt>Dados salvos</dt><dd>' + (rec && rec.contact ? 'Contato' : 'Sem contato') + (rec && rec.lead_days != null ? ' e prazo' : '') + '</dd></div></dl>' : '';
        var topBtn = on ? '<button type="button" class="btn btn--ghost btn--sm" data-del>Remover</button>' : '<button type="button" class="btn btn--sm" data-save>Adicionar</button>';
        var cfg = '<div class="ap2-top">' + tile(36) + '<div class="ap2-tt"><b>' + esc(e.name) + '</b><span class="ap2-st ' + (on ? 'on' : '') + '">' + st + '</span><small>' + esc(e.desc) + '</small></div>' + topBtn + '</div>' + acct + stats +
          '<div class="ap2-lead"><p>' + esc(e.desc) + (e.ml ? ' Também vende pelo Mercado Livre.' : '') + ' A Stark busca contato e prazo no site do fornecedor e guarda tudo na sua lista.</p><button type="button" class="btn ' + (on ? 'btn--ghost' : '') + '" data-save>' + (on ? 'Atualizar dados' : 'Adicionar fornecedor') + '</button></div>' +
          '<h2 class="ip-h2">Dados do fornecedor</h2>' + (ready ? form : '<div class="empty">Carregando...</div>') + perms +
          '<h2 class="ip-h2">Como adicionar</h2><ol class="ip-ol">' + steps.map(function (t, i) { return '<li><i>' + (i + 1) + '</i>' + esc(t) + '</li>'; }).join('') + '</ol>' + uses +
          '<p class="ip-fn">Confira prazos, valores e condições direto com o fornecedor antes de fechar. Os dados ficam só na sua conta.</p>' + foot;
        var about = '<h2 class="ip-h2" style="margin-top:0">Informações</h2><dl class="ip-info"><div><dt>Origem</dt><dd>' + esc(e.origin) + '</dd></div><div><dt>Categoria</dt><dd>' + esc(e.cat) + '</dd></div>' + (e.url ? '<div><dt>Site</dt><dd><a href="' + esc(e.url) + '" target="_blank" rel="noopener noreferrer">Abrir ↗</a></dd></div>' : '') + '<div><dt>Preço</dt><dd>Grátis para guardar na sua lista.</dd></div></dl>';
        box.innerHTML = '<a class="ip-back" href="#meus">‹ Meus fornecedores</a><div class="ip-hd ap2-hd">' + tile(60) + '<div class="ip-hdt"><h1>' + esc(e.name) + (e.flag ? ' ' + FLAG : '') + '</h1><span class="ip-st ' + (on ? 'on' : '') + '">' + st + '</span></div></div>' +
          '<div class="ip-tabs ip-tabs2" role="tablist">' + [['cfg', 'Configurações do fornecedor'], ['about', 'Sobre']].map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" aria-selected="' + (tb === t[0]) + '" class="' + (tb === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div class="ip-body">' + (tb === 'cfg' ? cfg : about) + '</div>';
        box.querySelector('.ip-tabs2').onclick = function (ev) { var b = ev.target.closest('button'); if (!b) return; tb = b.dataset.t; render(); };
        var svs = box.querySelectorAll('[data-save]'), dls = box.querySelectorAll('[data-del]');
        svs.forEach(function (sv) { sv.onclick = async function () { var c = box.querySelector('[name=contact]').value.trim(), l = box.querySelector('[name=lead]').value.trim(), nt = box.querySelector('[name=note]').value.trim(); svs.forEach(function (x) { x.disabled = true; }); sv.textContent = 'Salvando...';
          try { if (rec) await api('/api/my-suppliers/' + rec.id, undefined, 'DELETE'); await api('/api/my-suppliers', { name: e.name, contact: c, link: e.link, category: e.cat, lead_days: l, note: nt || e.note }); toast('Fornecedor salvo na sua lista'); await refresh(); } catch (er) { toast(er.message); svs.forEach(function (x) { x.disabled = false; }); sv.disabled = false; sv.textContent = rec ? 'Atualizar dados' : 'Adicionar fornecedor'; } }; });
        dls.forEach(function (dl) { dl.onclick = async function () { dl.disabled = true; try { await api('/api/my-suppliers/' + rec.id, undefined, 'DELETE'); toast('Fornecedor removido'); await refresh(); } catch (er) { toast(er.message); dl.disabled = false; } }; });
      }
      async function refresh() { try { var d = await api('/api/my-suppliers'); rec = (d.items || []).filter(function (x) { return x.name === e.name; })[0] || null; } catch (er) { rec = null; } ready = true; if (box.isConnected) render(); }
      box.addEventListener('load', lgFix, true); box.addEventListener('error', lgFix, true);
      render(); refresh();
      if (e.o) api('/api/supplier-info?d=' + encodeURIComponent(e.o.replace(/^https?:\/\/(www\.)?/, ''))).then(function (d) { auto = d && (d.contact || d.lead_days != null) ? { state: 'ok', contact: d.contact || '', lead: d.lead_days } : { state: 'none', contact: '', lead: null }; }).catch(function () { auto = { state: 'none', contact: '', lead: null }; }).then(function () { if (box.isConnected && !box.querySelector('.sd-ed[open]')) render(); });
    }
    SUP = { det: det };
    m.querySelector('#sp-pg').addEventListener('load', lgFix, true); m.querySelector('#sp-pg').addEventListener('error', lgFix, true); m.querySelector('#sp-or').addEventListener('error', lgFix, true);
    list.addEventListener('load', lgFix, true); list.addEventListener('error', lgFix, true);
    sg.addEventListener('load', lgFix, true); sg.addEventListener('error', lgFix, true);
    m.querySelector('#sp-or').onclick = function (e) { var b = e.target.closest('[data-o]'); if (!b) return; var sel = m.querySelector('#sp-do'); sel.value = b.dataset.o; sel.dispatchEvent(new Event('change')); };
    m.querySelector('#sp-ch').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; m.querySelector('#sp-dn').value = b.dataset.v; drawNat(); if (dg.dataset.ok) mlRun(); };
    sg.onclick = function (e) { if (e.target.closest('[data-more]')) { shN += PG; drawNat(); return; } if (e.target.closest('a')) return; var r = e.target.closest('.sr'); if (r) location.hash = '#meus-n' + r.dataset.i; };
    function drawDir() {
      Object.keys(pool).forEach(function (k) { try { sessionStorage.setItem('sml:' + k, JSON.stringify(pool[k])); } catch (e) {} });
      var all = Object.keys(pool).map(function (k) { return pool[k]; }).sort(function (a, b) { return b.score - a.score; });
      m.querySelector('#sp-mc').textContent = all.length || '';
      dg.innerHTML = all.length ? all.slice(0, shM).map(function (s, i) { var on = mine[s.nickname]; return '<article class="sr" tabindex="0" data-i="' + esc(s.seller_id) + '" style="animation-delay:' + Math.min(i, 8) * 30 + 'ms">' + srAv(s.nickname, '', s.logo) + '<div class="sr-b"><div class="sr-n"><b>' + esc(s.nickname) + '</b><span class="sr-ml">' + esc(LVL[s.level] || 'Verificado') + '</span></div><p>' + (s.positive * 100).toFixed(1).replace('.', ',') + '% positivas · ' + s.completed.toLocaleString('pt-BR') + ' vendas</p></div><div class="sr-x"><button type="button" class="sr-btn' + (on ? ' on' : '') + '" data-c="' + esc(s.seller_id) + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Na lista' : 'Configurar') + '</button></div></article>'; }).join('') + (all.length > shM ? '<button type="button" class="sr-more" data-more="m">Mostrar mais <em>' + Math.min(PG, all.length - shM) + '</em> de ' + (all.length - shM) + ' restantes</button>' : '') : '<div class="mp-empty"><b>Nenhum fornecedor encontrado</b><p>Tente outro nicho.</p></div>';
    }
    function detMl(id) { var s = pool[id]; if (!s) return; var on = mine[s.nickname], d = srDet('<div class="srm-h">' + srAv(s.nickname, '', s.logo, true) + '<div><h3>' + esc(s.nickname) + '</h3><div class="srm-t"><span class="sr-ml">' + esc(LVL[s.level] || 'Vendedor verificado') + '</span></div></div></div><div class="srm-st"><div><b>' + (s.positive * 100).toFixed(1).replace('.', ',') + '%</b><span>avaliações positivas</span></div><div><b>' + s.completed.toLocaleString('pt-BR') + '</b><span>vendas concluídas</span></div></div><p class="srm-n">Vendedor verificado do Mercado Livre. A Stark escolhe o mais próximo do seu cliente a cada venda.</p><div class="srm-a"><a class="btn btn--ghost" href="https://www.mercadolivre.com.br/perfil/' + encodeURIComponent(s.nickname) + '" target="_blank" rel="noopener noreferrer">Ver no Mercado Livre</a><button type="button" class="btn" id="srm-add"' + (on ? ' disabled' : '') + '>' + (on ? 'Já está na sua lista' : 'Adicionar à lista') + '</button></div>'); d.ov.querySelector('#srm-add').onclick = function () { var b = dg.querySelector('[data-c="' + id + '"]'); if (b) b.click(); d.close(); }; }
    function fetchQ(s) { var key = 'sdir:' + s.toLowerCase(), c = null; try { c = JSON.parse(sessionStorage.getItem(key)); } catch (e) {} if (c) return Promise.resolve(c); return api('/api/suppliers?q=' + encodeURIComponent(s)).then(function (d) { var r = d.suppliers || []; try { sessionStorage.setItem(key, JSON.stringify(r)); } catch (e) {} return r; }); }
    async function loadDir(qs) { dg.innerHTML = '<div class="empty">Buscando fornecedores...</div>'; pool = {};
      var res = await Promise.all(qs.map(function (s) { return fetchQ(s).catch(function (e) { return e; }); })); if (!dg.isConnected) return;
      var err = null; res.forEach(function (r) { if (r instanceof Error) err = r; else r.forEach(function (s) { pool[s.seller_id] = s; }); });
      if (!Object.keys(pool).length && err) { m.querySelector('#sp-mc').textContent = ''; dg.innerHTML = '<div class="mp-empty"><b>Vendedores do Mercado Livre indisponíveis agora</b><p>Eles aparecem aqui assim que a conexão com o Mercado Livre estiver ativa. Enquanto isso, use os fornecedores nacionais.</p></div>'; return; } drawDir(); }
    var dtm = null;
    function mlRun() { var q = m.querySelector('#sp-dq').value.trim(), c = m.querySelector('#sp-dn').value; var ov = m.querySelector('#sp-do').value; if (ov !== '' && ov !== 'm') return; loadDir(q.length >= 2 ? [q] : c ? [MLQ[c] || c] : DN.slice(0, 4)); }
    m.querySelector('#sp-dn').onchange = function () { drawNat(); if (dg.dataset.ok) mlRun(); };
    m.querySelector('#sp-do').onchange = function () { drawNat(); if ((this.value === '' || this.value === 'm') && !dg.dataset.ok) { dg.dataset.ok = 1; mlRun(); } };
    m.querySelector('#sp-dq').oninput = function () { drawNat(); clearTimeout(dtm); dtm = setTimeout(function () { if (dg.dataset.ok) mlRun(); }, 600); };
    dg.addEventListener('load', lgFix, true); dg.addEventListener('error', lgFix, true);
    dg.onclick = function (e) { var mb = e.target.closest('[data-more]'); if (mb) { shM += PG; drawDir(); return; } if (e.target.closest('a')) return; var r = e.target.closest('.sr'); if (r) location.hash = '#meus-m' + r.dataset.i; };
    drawNat(); load();
  };
  V.planos = function (m) {
    var WAP = 'https://wa.me/5511918270427?text=';
    var CK = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>';
    var ROWS = [
      ['Catálogo', [['Produtos no catálogo', ['30', '150', 'Ilimitado']]]],
      ['Vender', [['Pesquisa por nicho e importação em 1 clique', [1, 1, 1]], ['Monitor de preços e estoque automático', [1, 1, 1]], ['Rastreamento dos pedidos do Mercado Livre', [1, 1, 1]]]],
      ['Atendimento', [['Sugestões de resposta para perguntas', [1, 1, 1]], ['Respostas sugeridas para avaliações', [0, 1, 1]], ['Resposta automática a perguntas', [0, 1, 1]]]],
      ['Resultados', [['Faturamento e lucro em tempo real', [0, 1, 1]]]],
      ['Suporte', [['Atendimento da equipe Stark', ['Padrão', 'Padrão', 'Prioridade']]]]
    ];
    var COPY = {
      start: { for: 'Para quem está começando', lead: 'Tudo para publicar e acompanhar suas primeiras vendas.', head: 'Incluído', items: ['Até 30 produtos no catálogo', 'Pesquisa por nicho e importação em 1 clique', 'Rastreamento dos pedidos', 'Monitor de preços e estoque'] },
      pro: { for: 'Para quem quer crescer', lead: 'Atendimento no automático e números da operação em tempo real.', head: 'Tudo do Start, mais', items: ['Até 150 produtos no catálogo', 'Resposta automática a perguntas', 'Respostas sugeridas para avaliações', 'Faturamento e lucro em tempo real'] },
      escala: { for: 'Para quem vende em volume', lead: 'Sem limite de catálogo e com a equipe Stark priorizando você.', head: 'Tudo do Pro, mais', items: ['Catálogo sem limite de produtos', 'Prioridade no suporte', 'Tudo do plano Pro incluído'] }
    };
    m.innerHTML = '<div class="mp-top"><div><h1 class="mp-h">Planos</h1><p class="mp-sub">Os recursos de operação são os mesmos em todos. O que muda é o tamanho do catálogo e o nível de automação. Cancele quando quiser.</p></div></div><div class="pl2-cy" id="pl2y" role="group" aria-label="Ciclo de cobrança"><button type="button" data-c="month" class="on">Mensal</button><button type="button" data-c="year">Anual <em>-50%</em></button></div><div class="pl2" id="pl2"><div class="empty">Carregando...</div></div><section class="cc-card pl2-cmp" id="pl2c" hidden><header><div><h2>Compare os planos</h2><p>Veja o que cada plano inclui.</p></div></header><div class="pl2-t" id="pl2t"></div></section><p class="pl2-fn">Pagamento por Pix ou cartão de crédito. A troca de um plano ativo é feita pelo nosso suporte.</p>';
    var box = m.querySelector('#pl2');
    Promise.all([api('/api/plans'), api('/api/me')]).then(function (data) {
      if (!box.isConnected) return;
      var plans = data[0].plans, cur = data[1].subscription, active = !!(cur && cur.active);
      var yr = false;
      function drawPlans() { box.innerHTML = plans.map(function (p, i) {
        var c = COPY[p.id] || { for: p.tagline, lead: '', head: 'Incluído', items: p.features || [] }, mine = active && cur.plan === p.id, dark = !!p.highlight;
        var cta = active ? (mine ? '<button class="btn btn--ghost" type="button" disabled>Seu plano atual</button>' : '<a class="btn ' + (dark ? 'pl2-w' : 'btn--ghost') + '" target="_blank" rel="noopener" href="' + WAP + encodeURIComponent('Olá! Quero trocar para o plano ' + p.name + '.') + '">Trocar para ' + esc(p.name) + '</a>') : '<a class="btn ' + (dark ? 'pl2-w' : '') + '" href="/comecar/?plano=' + encodeURIComponent(p.id) + (yr ? '&ciclo=anual' : '') + '&pagar=1">Assinar ' + esc(p.name) + '</a>';
        return '<article class="pl2-c' + (dark ? ' dk' : '') + '" style="--i:' + i + '"><div class="pl2-h"><h2>' + esc(p.name) + '</h2>' + (mine ? '<span class="pl2-b">Seu plano</span>' : dark ? '<span class="pl2-b">Mais escolhido</span>' : '') + '</div><p class="pl2-for">' + esc(c.for) + '</p><div class="pl2-pr">' + (yr ? '<s>' + money(p.price_cents / 100) + '</s>' : '') + '<b>' + money((yr ? p.annual_price_cents / 12 : p.price_cents) / 100) + '</b><span>/mês</span></div>' + (yr ? '<p class="pl2-yr">Cobrado ' + money(p.annual_price_cents / 100) + ' por ano · economize ' + money((p.price_cents * 12 - p.annual_price_cents) / 100) + '</p>' : '') + '<p class="pl2-ld">' + esc(c.lead) + '</p>' + cta + '<div class="pl2-ih">' + esc(c.head) + '</div><ul>' + c.items.map(function (t, k) { return '<li style="--k:' + k + '"><span>' + CK + '</span>' + esc(t) + '</li>'; }).join('') + '</ul></article>';
      }).join(''); }
      drawPlans();
      m.querySelector('#pl2y').onclick = function (e) { var b = e.target.closest('[data-c]'); if (!b) return; yr = b.dataset.c === 'year'; m.querySelectorAll('#pl2y button').forEach(function (x) { x.classList.toggle('on', x === b); }); drawPlans(); };
      box.onclick = function (e) {
        var a = e.target.closest('a.btn[href^="/comecar/"]'); if (!a || a.classList.contains('go')) return;
        e.preventDefault(); var card = a.closest('.pl2-c'), r = a.getBoundingClientRect(), rp = document.createElement('i');
        rp.className = 'pl2-rp'; rp.style.left = (e.clientX - r.left) + 'px'; rp.style.top = (e.clientY - r.top) + 'px'; a.appendChild(rp);
        a.classList.add('go'); a.dataset.t = a.textContent; a.innerHTML = '<span class="pl2-sp"></span>Preparando seu plano'; a.appendChild(rp);
        box.classList.add('busy'); card.classList.add('pick');
        setTimeout(function () { location.href = a.getAttribute('href'); }, 750);
      };
      var cmp = m.querySelector('#pl2c'), t = m.querySelector('#pl2t'); cmp.hidden = false;
      t.innerHTML = '<div class="pl2-tr pl2-th"><span></span>' + plans.map(function (p) { return '<span class="' + (active && cur.plan === p.id ? 'me' : '') + '">' + esc(p.name) + '</span>'; }).join('') + '</div>' + ROWS.map(function (g) {
        return '<div class="pl2-tg">' + g[0] + '</div>' + g[1].map(function (r) { return '<div class="pl2-tr"><span>' + r[0] + '</span>' + r[1].map(function (v) { return '<span>' + (v === 1 ? '<i class="y">' + CK + '</i>' : v === 0 ? '<i class="n">—</i>' : '<b>' + v + '</b>') + '</span>'; }).join('') + '</div>'; }).join('');
      }).join('');
    }).catch(function (e) { failure(box, e); });
  };

  /* ---------- Integrações ---------- */
  /* ---------- Integrações (padrão Stark Checkout: lista de apps + página do app com abas) ---------- */
  var WA = 'https://wa.me/5511918270427?text=';
  var APPS = [
    { id: 'mercadolivre', name: 'Mercado Livre', desc: 'Publique anúncios, receba pedidos e responda perguntas pela sua conta.', img: '/mercado-livre-icon.png', bg: '#FFE600', live: true, auth: '/api/ml/auth', off: '/api/ml/disconnect', dev: 'Mercado Livre', site: 'https://www.mercadolivre.com.br',
      intro: 'Conecte a sua conta do Mercado Livre para a Stark publicar anúncios, ler pedidos e rastreamento e responder perguntas dos compradores.',
      steps: ['Toque em Conectar Mercado Livre.', 'Entre na sua conta do Mercado Livre, se ainda não estiver.', 'Autorize a Stark. Você volta para o painel já conectado.'],
      perms: [['Anúncios', 'Leitura e escrita', 'Criar, atualizar e pausar os anúncios publicados pela Stark.'], ['Pedidos', 'Leitura', 'Ler vendas pagas, dados de entrega e código de rastreio.'], ['Perguntas e avaliações', 'Leitura e escrita', 'Ler perguntas e responder, manualmente ou pela resposta automática.'], ['Dados da conta', 'Leitura', 'Apelido e identificação do vendedor.']] },
    { id: 'shopee', name: 'Shopee', desc: 'Venda os mesmos produtos na Shopee com pedidos no mesmo painel.', img: '/integracoes-logos/shopee-icon.png', bg: '#EE4D2D', auth: '/api/shopee/auth', off: '/api/shopee/disconnect', uses: [['Conexão', 'autorize a Stark a acessar a sua loja da Shopee com segurança.'], ['Produtos', 'leve os produtos do catálogo da Stark para a sua loja (em liberação).'], ['Pedidos', 'veja as vendas da Shopee no mesmo painel (em liberação).']], dev: 'Shopee', site: 'https://shopee.com.br',
      intro: 'Venda os produtos do seu catálogo também na Shopee e acompanhe os pedidos no mesmo painel.',
      steps: ['Toque em Conectar Shopee.', 'Entre na sua conta de vendedor da Shopee, se ainda não estiver.', 'Autorize a Stark. Você volta para o painel já conectado.'],
      perms: [['Produtos', 'Leitura e escrita', 'Criar e atualizar produtos na sua loja da Shopee.'], ['Pedidos', 'Leitura', 'Ler vendas e dados de envio.']] },
    { id: 'shopify', name: 'Shopify', desc: 'Conecte sua loja Shopify e sincronize catálogo e pedidos.', img: '/integracoes-logos/shopify-icon.png', bg: '#004C3F', dev: 'Shopify', site: 'https://www.shopify.com/br',
      intro: 'Sincronize catálogo e pedidos entre a sua loja Shopify e a Stark.',
      steps: ['Toque em Solicitar conexão e fale com a Stark pelo WhatsApp.', 'Informe o endereço .myshopify.com da sua loja.', 'A Stark libera a conexão e avisa você aqui no painel.'],
      perms: [['Produtos', 'Leitura e escrita', 'Importar e atualizar o catálogo da loja.'], ['Pedidos', 'Leitura', 'Ler vendas pagas e envio.']] },
    { id: 'nuvemshop', name: 'Nuvemshop', desc: 'Leve seus produtos para a Nuvemshop e acompanhe as vendas.', img: '/integracoes-logos/nuvemshop-icon.png', bg: '#1F4FD8', dev: 'Nuvemshop', site: 'https://www.nuvemshop.com.br',
      intro: 'Leve os produtos do seu catálogo para a Nuvemshop e acompanhe as vendas pela Stark.',
      steps: ['Toque em Solicitar conexão e fale com a Stark pelo WhatsApp.', 'Informe o endereço da sua loja na Nuvemshop.', 'A Stark libera a conexão e avisa você aqui no painel.'],
      perms: [['Produtos', 'Leitura e escrita', 'Criar e atualizar produtos na loja.'], ['Pedidos', 'Leitura', 'Ler vendas e envio.']] },
    { id: 'amazon', name: 'Amazon', desc: 'Anuncie na Amazon e centralize a operação na Stark.', img: '/integracoes-logos/amazon-icon.png', bg: '#232F3E', dev: 'Amazon', site: 'https://venda.amazon.com.br',
      intro: 'Anuncie na Amazon e centralize produtos e pedidos na Stark.',
      steps: ['Toque em Solicitar conexão e fale com a Stark pelo WhatsApp.', 'Informe o e-mail da sua conta de vendedor da Amazon.', 'A Stark libera a conexão e avisa você aqui no painel.'],
      perms: [['Produtos', 'Leitura e escrita', 'Criar e atualizar ofertas.'], ['Pedidos', 'Leitura', 'Ler vendas e envio.']] }
  ];
  APPS[0].cat = 'Canais de venda'; APPS[0].feat = 1; APPS[1].cat = 'Canais de venda'; APPS[1].feat = 1; APPS[2].cat = 'Canais de venda'; APPS[3].cat = 'Canais de venda'; APPS[4].cat = 'Canais de venda';
  var GEN = { 'Canais de venda': [['Produtos', 'Leitura e escrita', 'Criar e atualizar produtos no canal.'], ['Pedidos', 'Leitura', 'Ler vendas e dados de envio.']], 'Pagamentos': [['Pagamentos', 'Leitura', 'Ler cobranças e status de pagamento.'], ['Conta', 'Leitura', 'Identificação da conta conectada.']], 'Frete e logística': [['Cotação de frete', 'Leitura', 'Calcular prazo e valor de envio.'], ['Etiquetas e rastreio', 'Leitura e escrita', 'Gerar etiquetas e ler o código de rastreio.']], 'ERP e contabilidade': [['Pedidos', 'Leitura e escrita', 'Enviar pedidos e notas fiscais.'], ['Produtos', 'Leitura', 'Ler cadastro de produtos e estoque.']], 'Marketing': [['Campanhas', 'Leitura', 'Ler desempenho de anúncios e públicos.'], ['Conta', 'Leitura', 'Identificação da conta conectada.']], 'Atendimento': [['Conversas', 'Leitura e escrita', 'Ler e responder mensagens de clientes.'], ['Contatos', 'Leitura', 'Ler dados de contato dos clientes.']] };
  function mk(id, name, cat, dom, desc, feat) {
    var A = { id: id, name: name, cat: cat, dom: dom, desc: desc, img: '/api/logo?v=4&d=' + dom, bg: '#fff', dev: name, site: 'https://' + dom, feat: feat ? 1 : 0, intro: desc + ' Conecte a Stark ao ' + name + ' para trabalhar tudo em um lugar só.', steps: ['Toque em Solicitar conexão e fale com a Stark pelo WhatsApp.', 'Informe os dados da sua conta no ' + name + '.', 'A Stark libera a conexão e avisa você aqui no painel.'], perms: GEN[cat], uses: [['Conexão', 'a Stark conecta a sua conta do ' + name + ' com segurança.'], ['Sincronização', 'dados da sua operação ficam organizados no painel (em liberação).'], ['Acompanhamento', 'a equipe da Stark acompanha a liberação pelo WhatsApp.']] };
    APPS.push(A); return A;
  }
  var HOOK = [['Pedidos', 'Envio', 'Pedido novo, entregue ou com problema.'], ['Estoque e custos', 'Envio', 'Produto sem estoque e custo do fornecedor que subiu.'], ['Conexões', 'Envio', 'Aviso quando uma conexão expira.']];
  var PUSH = {
    telegram: { f: [['token', 'Token do bot', '123456789:AAH…', 1], ['chat', 'ID do chat ou @canal', '123456789', 0]], st: ['Abra o @BotFather no Telegram, envie /newbot e copie o token do bot.', 'Descubra o seu ID de chat falando com o @userinfobot, ou use o @canal onde o bot é administrador.', 'Cole os dois campos abaixo e toque em Conectar.'] },
    discord: { f: [['url', 'URL do webhook', 'https://discord.com/api/webhooks/…', 1]], st: ['No Discord, abra o canal e vá em Editar canal › Integrações › Webhooks.', 'Toque em Novo webhook e em Copiar URL do webhook.', 'Cole a URL abaixo e toque em Conectar.'] },
    slack: { f: [['url', 'URL do webhook', 'https://hooks.slack.com/services/…', 1]], st: ['Em api.slack.com/apps crie um app e ative Incoming Webhooks.', 'Toque em Add New Webhook to Workspace e escolha o canal.', 'Cole a URL abaixo e toque em Conectar.'] },
    zapier: { f: [['url', 'URL do webhook', 'https://hooks.zapier.com/hooks/catch/…', 1]], st: ['No Zapier crie um Zap com o gatilho Webhooks by Zapier › Catch Hook.', 'Copie a URL do webhook que o Zapier mostra.', 'Cole abaixo e toque em Conectar. Use Enviar teste para o Zapier reconhecer os campos.'] },
    make: { f: [['url', 'URL do webhook', 'https://hook.make.com/…', 1]], st: ['No Make crie um cenário com o módulo Webhooks › Custom webhook.', 'Copie o endereço do webhook.', 'Cole abaixo e toque em Conectar. Use Enviar teste para o Make reconhecer os dados.'] },
    n8n: { f: [['url', 'URL do webhook (Production)', 'https://seu-n8n.com/webhook/…', 1]], st: ['No n8n adicione um nó Webhook com método POST.', 'Copie a Production URL do nó.', 'Cole abaixo e toque em Conectar.'] }
  };
  [['telegram', 'Telegram', 'telegram.org', 'Receba pedidos, estoque e alertas de custo direto no Telegram.', 1], ['discord', 'Discord', 'discord.com', 'Alertas da sua loja em um canal do Discord.', 0], ['slack', 'Slack', 'slack.com', 'Alertas da sua loja em um canal do Slack.', 0], ['zapier', 'Zapier', 'zapier.com', 'Envie os eventos da Stark para planilhas, CRM e mais de 6 mil apps.', 1], ['make', 'Make', 'make.com', 'Automatize a operação enviando eventos da Stark para o Make.', 0], ['n8n', 'n8n', 'n8n.io', 'Conecte a Stark ao seu n8n com um webhook.', 0]].forEach(function (x) {
    var A = mk(x[0], x[1], 'Automação e alertas', x[2], x[3], x[4]); A.push = 1; A.live = true; A.fields = PUSH[x[0]].f; A.steps = PUSH[x[0]].st; A.perms = HOOK;
    A.intro = x[3] + ' Escolha quais avisos quer receber e a Stark envia na hora.';
  });
  [['magalu', 'Magalu', 'Canais de venda', 'magazineluiza.com.br', 'Venda no Magalu e acompanhe pedidos pela Stark.'], ['tiktokshop', 'TikTok Shop', 'Canais de venda', 'tiktok.com', 'Leve seus produtos para o TikTok Shop.'], ['aliexpress', 'AliExpress', 'Canais de venda', 'aliexpress.com', 'Importe produtos e pedidos do AliExpress.'],
    ['stripe', 'Stripe', 'Pagamentos', 'stripe.com', 'Receba pagamentos online com cartão e carteiras digitais.', 1], ['mercadopago', 'Mercado Pago', 'Pagamentos', 'mercadopago.com.br', 'Pix, cartão e boleto com a conta Mercado Pago.', 1], ['pagbank', 'PagBank', 'Pagamentos', 'pagbank.com.br', 'Receba vendas pelo PagBank.'], ['asaas', 'Asaas', 'Pagamentos', 'asaas.com', 'Cobranças, Pix e boletos com o Asaas.'], ['pagarme', 'Pagar.me', 'Pagamentos', 'pagar.me', 'Gateway de pagamento para a sua operação.'],
    ['melhorenvio', 'Melhor Envio', 'Frete e logística', 'melhorenvio.com.br', 'Cote fretes e gere etiquetas de várias transportadoras.', 1], ['correios', 'Correios', 'Frete e logística', 'correios.com.br', 'Envios e rastreio pelos Correios.'], ['jadlog', 'Jadlog', 'Frete e logística', 'jadlog.com.br', 'Envios e rastreio pela Jadlog.'], ['loggi', 'Loggi', 'Frete e logística', 'loggi.com', 'Coleta e entrega rápida para a sua loja.'], ['frenet', 'Frenet', 'Frete e logística', 'frenet.com.br', 'Compare transportadoras em um só lugar.'],
    ['bling', 'Bling', 'ERP e contabilidade', 'bling.com.br', 'Envie pedidos e notas fiscais para o Bling.', 1], ['tiny', 'Tiny ERP', 'ERP e contabilidade', 'tiny.com.br', 'Sincronize pedidos e estoque com o Tiny.'], ['omie', 'Omie', 'ERP e contabilidade', 'omie.com.br', 'Gestão financeira e fiscal com o Omie.'], ['contaazul', 'Conta Azul', 'ERP e contabilidade', 'contaazul.com', 'Financeiro e contabilidade com o Conta Azul.'], ['nuvemfiscal', 'Nuvem Fiscal', 'ERP e contabilidade', 'nuvemfiscal.com.br', 'Emita notas fiscais automaticamente.'],
    ['metaads', 'Meta Ads', 'Marketing', 'facebook.com', 'Acompanhe anúncios do Facebook e Instagram.'], ['googleads', 'Google Ads', 'Marketing', 'ads.google.com', 'Acompanhe campanhas no Google.'], ['googleanalytics', 'Google Analytics', 'Marketing', 'analytics.google.com', 'Veja o tráfego e as conversões da sua loja.'], ['mailchimp', 'Mailchimp', 'Marketing', 'mailchimp.com', 'E-mail marketing para os seus clientes.'], ['rdstation', 'RD Station', 'Marketing', 'rdstation.com', 'Automação de marketing com o RD Station.'],
    ['whatsapp', 'WhatsApp Business', 'Atendimento', 'whatsapp.com', 'Atenda clientes pelo WhatsApp Business.', 1], ['zendesk', 'Zendesk', 'Atendimento', 'zendesk.com', 'Central de atendimento com o Zendesk.'], ['tawk', 'Tawk.to', 'Atendimento', 'tawk.to', 'Chat ao vivo para a sua loja.'], ['octadesk', 'Octadesk', 'Atendimento', 'octadesk.com', 'Atendimento multicanal com o Octadesk.']
  ].forEach(function (x) { mk(x[0], x[1], x[2], x[3], x[4], x[5]); });
  APPS = APPS.filter(function (a) { return !a.push && a.cat !== 'Pagamentos' && a.cat !== 'Frete e logística' && a.cat !== 'ERP e contabilidade'; });
  var CATORD = ['Canais de venda', 'Marketing', 'Atendimento'];
  document.addEventListener('error', function (e) { var im = e.target; if (!im || im.tagName !== 'IMG' || !im.dataset || !im.dataset.d) return; if (!im.dataset.f) { im.dataset.f = '1'; im.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(im.dataset.d) + '&sz=256'; } else im.style.visibility = 'hidden'; }, true);
  var byId = {}; APPS.forEach(function (a) { byId[a.id] = a; });
  var tile = function (a, s) { return '<span class="ip-lg" style="width:' + s + 'px;height:' + s + 'px;background:' + a.bg + '"><img src="' + a.img + '" alt="" decoding="async"' + (a.dom ? ' data-d="' + a.dom + '"' : '') + '></span>'; };
  var conns = function () { return api('/api/me').then(function (d) { return { ml: d.ml || null, shopee: d.shopee || null, shopeeOk: !!d.shopee_available, apps: d.apps || [] }; }).catch(function () { return { ml: null, shopee: null, shopeeOk: false, apps: [] }; }); };
  window.starkApps = { connected: function (me) { var o = []; if (!me) return o; if (me.ml) o.push(byId.mercadolivre); if (me.shopee) o.push(byId.shopee); (me.apps || []).forEach(function (id) { if (byId[id]) o.push(byId[id]); }); return o; } };
  function syncSide() { api('/api/me').then(function (d) { if (window.starkSide) window.starkSide(d); }).catch(function () {}); }
  V.integracoes = function (m) {
    var tab = 'inst', q = '', cn = { ml: null, shopee: null, shopeeOk: false, apps: [] }, ready = false;
    var lv = function (a) { return a.id === 'shopee' ? cn.shopeeOk : !!a.live; }, onn = function (a) { return lv(a) && !!(a.id === 'mercadolivre' ? cn.ml : a.id === 'shopee' ? cn.shopee : a.push ? cn.apps.indexOf(a.id) > -1 : null); };
    m.innerHTML = '<div class="mp-top"><div><h1 class="mp-h">Aplicativos</h1><p class="mp-sub">Conecte a Stark aos canais onde você vende. Produtos, pedidos e entregas em um lugar só.</p></div></div>' +
      '<nav class="ip-tabs" aria-label="Aplicativos"><button type="button" data-t="inst" class="on">Instalado</button><button type="button" data-t="all">Todos os apps</button></nav>' +
      '<label class="cf-s ip-s"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M11 18a7 7 0 100-14 7 7 0 000 14zM20 21l-4.5-4.5"/></svg><input id="ipq" type="search" placeholder="Buscar aplicativos" aria-label="Buscar aplicativos"></label><div id="ipb"></div>';
    function badge(a) { var live = lv(a), on = onn(a); return '<span class="ip-st ' + (on ? 'on' : live ? 'av' : '') + '">' + (live ? (on ? 'Conectado' : 'Disponível') : 'Em liberação') + '</span>'; }
    function row(a) {
      var live = lv(a), on = onn(a), act = live ? (on ? 'Gerenciar' : 'Conectar') : 'Ver detalhes';
      return '<a class="ip-row" href="#integracoes-' + a.id + '">' + tile(a, 44) + '<span class="ip-t"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></span>' + badge(a) + '<span class="ip-go">' + act + '</span></a>';
    }
    function feat(a) { return '<a class="ip-fc" href="#integracoes-' + a.id + '">' + tile(a, 48) + '<span class="ip-t"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></span>' + badge(a) + '</a>'; }
    function promo() {
      var pick = ['mercadolivre', 'shopee', 'whatsapp', 'amazon', 'shopify', 'nuvemshop', 'magalu', 'tiktokshop', 'aliexpress', 'metaads', 'googleads', 'googleanalytics', 'mailchimp', 'rdstation', 'zendesk'].map(function (id) { return byId[id]; }).filter(Boolean);
      return '<section class="ip-promo"><div class="ip-pt"><h2>Procurando outras integrações?</h2><p>Diga qual app você usa para vender e a Stark prioriza a conexão.</p><a class="btn btn--ghost" target="_blank" rel="noopener" href="' + WA + encodeURIComponent('Olá! Quero sugerir uma integração para a Stark: ') + '">Sugerir integração ›</a></div><div class="ip-pg" aria-hidden="true">' + pick.map(function (a) { return tile(a, 64); }).join('') + '</div></section>';
    }
    function draw() {
      var el = document.getElementById('ipb'); if (!el) return; var k = q.toLowerCase().trim();
      var fit = function (a) { return !k || (a.name + ' ' + a.desc + ' ' + a.cat).toLowerCase().indexOf(k) > -1; };
      if (!ready) { el.innerHTML = '<div class="empty">Carregando...</div>'; return; }
      var out = '';
      if (tab === 'inst') {
        var list = APPS.filter(function (a) { return onn(a) && fit(a); });
        out = '<div class="ip-card">' + (list.length ? list.map(row).join('') : '<div class="ip-none"><b>' + (k ? 'Nenhum app encontrado.' : 'Nenhum aplicativo instalado ainda') + '</b>' + (k ? '' : '<p>Conecte o Mercado Livre ou um app de alertas para começar.</p><button type="button" class="btn" data-t="all">Ver todos os apps</button>') + '</div>') + '</div>';
        if (!k) out += '<h2 class="ip-h2">Em destaque</h2><div class="ip-fg">' + APPS.filter(function (a) { return a.feat && !onn(a); }).slice(0, 6).map(feat).join('') + '</div>';
      } else if (k) {
        var r = APPS.filter(fit); out = '<div class="ip-card">' + (r.length ? r.map(row).join('') : '<div class="ip-none"><b>Nenhum app encontrado.</b></div>') + '</div>';
      } else {
        out = '<h2 class="ip-h2" style="margin-top:20px">Em destaque</h2><div class="ip-fg">' + APPS.filter(function (a) { return a.feat; }).slice(0, 9).map(feat).join('') + '</div>' +
          CATORD.map(function (c) { var l = APPS.filter(function (a) { return a.cat === c; }); return l.length ? '<h2 class="ip-h2">' + c + ' <em class="ip-n">' + l.length + '</em></h2><div class="ip-card" style="margin-top:0">' + l.map(row).join('') + '</div>' : ''; }).join('');
      }
      el.innerHTML = out + (k ? '' : promo());
    }
    m.querySelector('.ip-tabs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; m.querySelectorAll('.ip-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
    m.querySelector('#ipb').onclick = function (e) { var b = e.target.closest('button[data-t]'); if (!b) return; tab = b.dataset.t; m.querySelectorAll('.ip-tabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.t === tab); }); draw(); };
    m.querySelector('#ipq').oninput = function () { q = this.value; draw(); };
    draw(); conns().then(function (c) { cn = c; ready = true; if (cn.ml || cn.shopee || cn.apps.length) { /* já há apps */ } if (m.isConnected) draw(); });
  };
  function pushPage(m, a) {
    var cfg = PUSH_CFG(a), conn = null, evs = {}, tab = 'cfg', ready = false;
    var chip = function (t) { return '<span class="ap2-chip">' + esc(t) + '</span>'; };
    function render() {
      var on = !!conn;
      var fld = a.fields.map(function (f) { return '<label class="sd-w"><span>' + esc(f[1]) + '</span><input name="' + f[0] + '" autocomplete="off" spellcheck="false" maxlength="500" placeholder="' + esc(on && conn[f[0]] ? conn[f[0]] + ' (deixe vazio para manter)' : f[2]) + '"' + (f[3] ? ' type="password"' : '') + '></label>'; }).join('');
      var ev = Object.keys(evs).map(function (k) { var c = conn ? conn.events.indexOf(k) > -1 : true; return '<label class="pp-ev"><input type="checkbox" name="ev" value="' + k + '"' + (c ? ' checked' : '') + '><span>' + esc(evs[k]) + '</span></label>'; }).join('');
      var form = '<div class="ap2-box sd-fm"><div class="sr-f pp-f">' + fld + '</div><div class="pp-evs"><small>Avisos que você quer receber</small><div>' + ev + '</div></div><div class="sr-fa"><button type="button" class="btn" id="pp-save">' + (on ? 'Salvar alterações' : 'Conectar ' + esc(a.name)) + '</button>' + (on ? '<button type="button" class="btn btn--ghost" id="pp-test">Enviar teste</button>' : '') + '</div></div>';
      var acct = on ? '<dl class="ip-kv"><div><dt>Situação</dt><dd>Conectado</dd></div><div><dt>Destino</dt><dd>' + esc(conn.chat || conn.url || a.name) + '</dd></div><div><dt>Avisos ativos</dt><dd>' + conn.events.length + ' de ' + Object.keys(evs).length + '</dd></div></dl>' : '';
      var top = '<div class="ap2-top">' + tile(a, 36) + '<div class="ap2-tt"><b>' + esc(a.name) + '</b><span class="ap2-st ' + (on ? 'on' : '') + '">' + (on ? 'Conectado' : 'Disponível') + '</span><small>' + esc(a.desc) + '</small></div>' + (on ? '<button type="button" class="btn btn--ghost btn--sm" id="pp-off">Desconectar</button>' : '') + '</div>';
      var perms = '<h2 class="ip-h2">O que a Stark envia</h2><div class="ap2-box">' + a.perms.map(function (p) { return '<div class="ap2-row"><div><b>' + esc(p[0]) + '</b><small>' + esc(p[2]) + '</small></div>' + chip(p[1]) + '</div>'; }).join('') + '</div>';
      var steps = '<h2 class="ip-h2">Como conectar</h2><ol class="ip-ol">' + a.steps.map(function (t, i) { return '<li><i>' + (i + 1) + '</i>' + esc(t) + '</li>'; }).join('') + '</ol>';
      var hook = ['zapier', 'make', 'n8n'].indexOf(a.id) > -1 ? '<h2 class="ip-h2">Formato dos dados</h2><pre class="pp-code">{ "source": "stark", "event": "order_new", "title": "Pedido confirmado", "body": "Produto ×1 · R$ 129,90 · #2000001", "link": "https://…/painel/#pedidos", "at": "2026-12-04T17:00:00Z" }</pre>' : '';
      var foot = '<div class="ap2-foot"><div><small>Criado por</small><a href="' + a.site + '" target="_blank" rel="noopener">' + esc(a.dev) + ' ↗</a></div><div><small>Suporte</small><a href="' + WA + encodeURIComponent('Olá! Preciso de ajuda com a integração ' + a.name + '.') + '" target="_blank" rel="noopener">WhatsApp da Stark ↗</a></div></div>';
      var body = tab === 'cfg' ? top + acct + '<div class="ap2-lead"><p>' + esc(a.intro) + '</p></div><h2 class="ip-h2">' + (on ? 'Configurações' : 'Conectar') + '</h2>' + (ready ? form : '<div class="empty">Carregando...</div>') + perms + steps + hook + '<p class="ip-fn">Os dados de conexão ficam só na sua conta e são usados apenas para enviar os avisos que você escolheu.</p>' + foot
        : '<h2 class="ip-h2" style="margin-top:0">Informações</h2><dl class="ip-info"><div><dt>Versão</dt><dd>1.0.0</dd></div><div><dt>Suporte</dt><dd><a href="' + WA + encodeURIComponent('Olá! Preciso de ajuda com a integração ' + a.name + '.') + '" target="_blank" rel="noopener">Falar com a Stark no WhatsApp</a></dd></div><div><dt>Criado por</dt><dd>' + esc(a.dev) + '<br><a href="' + a.site + '" target="_blank" rel="noopener">Site da empresa ↗</a></dd></div><div><dt>Preços</dt><dd>Grátis. Incluído em todos os planos da Stark.</dd></div></dl>';
      m.innerHTML = '<a class="ip-back" href="#integracoes">‹ Aplicativos</a><div class="ip-hd ap2-hd">' + tile(a, 60) + '<div class="ip-hdt"><h1>' + esc(a.name) + '</h1><span class="ip-st ' + (on ? 'on' : '') + '">' + (on ? 'Conectado' : 'Disponível') + '</span></div></div>' +
        '<div class="ip-tabs ip-tabs2" role="tablist">' + [['cfg', 'Configurações do aplicativo'], ['about', 'Sobre']].map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div class="ip-body">' + body + '</div>';
      m.querySelector('.ip-tabs2').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; render(); };
      var sv = m.querySelector('#pp-save'), ts = m.querySelector('#pp-test'), off = m.querySelector('#pp-off');
      if (sv) sv.onclick = function () { var b = {}; a.fields.forEach(function (f) { b[f[0]] = m.querySelector('[name=' + f[0] + ']').value.trim(); }); b.events = Array.prototype.map.call(m.querySelectorAll('[name=ev]:checked'), function (x) { return x.value; }); sv.disabled = true; sv.textContent = 'Salvando...';
        api('/api/apps/' + a.id, b).then(function () { return load(); }).then(function () { toast(on ? 'Alterações salvas' : a.name + ' conectado'); if (!on) { api('/api/apps/' + a.id + '/test', {}).then(function () { toast('Enviamos uma mensagem de teste'); }).catch(function () {}); } syncSide(); }).catch(function (e) { toast(e.message); sv.disabled = false; sv.textContent = on ? 'Salvar alterações' : 'Conectar ' + a.name; }); };
      if (ts) ts.onclick = function () { ts.disabled = true; ts.textContent = 'Enviando...'; api('/api/apps/' + a.id + '/test', {}).then(function () { toast('Teste enviado. Confira no ' + a.name + '.'); }).catch(function (e) { toast(e.message); }).then(function () { ts.disabled = false; ts.textContent = 'Enviar teste'; }); };
      if (off) off.onclick = function () { if (!confirm('Desconectar ' + a.name + '? Você para de receber os avisos.')) return; api('/api/apps/' + a.id, undefined, 'DELETE').then(function () { conn = null; toast(a.name + ' desconectado'); render(); syncSide(); }).catch(function (e) { toast(e.message); }); };
    }
    function load() { return api('/api/apps').then(function (d) { evs = d.events || {}; conn = (d.items || []).filter(function (x) { return x.app === a.id; })[0] || null; ready = true; if (m.isConnected) render(); }); }
    render(); load().catch(function (e) { ready = true; evs = {}; if (m.isConnected) { render(); toast(e.message); } });
  }
  function PUSH_CFG(a) { return a; }
  APPS.forEach(function (a) {
    V['integracoes-' + a.id] = function (m) {
      if (a.push) return pushPage(m, a);
      var tab = 'cfg', ml = null, ok = a.id !== 'shopee';
      function render() {
        var live = a.id === 'shopee' ? ok : !!a.live, on = live && !!ml;
        var menu = on ? '<div class="ip-kb"><button type="button" class="ip-kbb" aria-label="Mais opções" aria-haspopup="menu" aria-expanded="false">⋯</button><div class="ip-km" role="menu" hidden><button type="button" role="menuitem" id="ipoff">Desconectar</button></div></div>' : '';
        var USES = a.uses || [['Publicação', 'crie, atualize e pause anúncios direto do catálogo da Stark.'], ['Pedidos', 'veja vendas pagas, entrega e código de rastreio em um só lugar.'], ['Atendimento', 'responda perguntas dos compradores, manualmente ou no automático.']];
        var chip = function (t) { return '<span class="ap2-chip">' + esc(t) + '</span>'; };
        var perms = '<h2 class="ip-h2">Permissões do aplicativo</h2><div class="ap2-box">' + a.perms.map(function (p) { return '<div class="ap2-row"><div><b>' + esc(p[0]) + '</b><small>' + esc(p[2]) + '</small></div>' + chip(p[1]) + '</div>'; }).join('') + '</div>';
        var steps = '<h2 class="ip-h2">Como conectar</h2><ol class="ip-ol">' + a.steps.map(function (st, i) { return '<li><i>' + (i + 1) + '</i>' + esc(st) + '</li>'; }).join('') + '</ol>';
        var uses = '<h2 class="ip-h2">Casos de uso</h2><ul class="ap2-uses">' + USES.map(function (u) { return '<li><b>' + esc(u[0]) + ':</b> ' + esc(u[1]) + '</li>'; }).join('') + '</ul>';
        var foot = '<div class="ap2-foot"><div><small>Criado por</small><a href="' + a.site + '" target="_blank" rel="noopener">' + esc(a.dev) + ' ↗</a></div><div><small>Suporte</small><a href="' + WA + encodeURIComponent('Olá! Preciso de ajuda com a integração ' + a.name + '.') + '" target="_blank" rel="noopener">WhatsApp da Stark ↗</a></div></div>';
        var status = live ? (on ? 'Conectado' : 'Disponível') : 'Em liberação';
        var topBtn = live ? (on ? '<button type="button" class="btn btn--ghost btn--sm" id="ipoff2">Desconectar</button>' : '<a class="btn btn--sm" href="' + a.auth + '">Conectar</a>') : '<a class="btn btn--sm" target="_blank" rel="noopener" href="' + WA + encodeURIComponent('Olá! Quero conectar minha loja ' + a.name + ' na Stark.') + '">Solicitar conexão</a>';
        var top = '<div class="ap2-top">' + tile(a, 36) + '<div class="ap2-tt"><b>' + esc(a.name) + '</b><span class="ap2-st ' + (on ? 'on' : live ? 'av' : 'soon') + '">' + status + '</span><small>' + esc(a.desc) + '</small></div>' + topBtn + '</div>';
        var lead = '<div class="ap2-lead"><p>' + esc(a.intro) + '</p>' + (live ? '<a class="btn ' + (on ? 'btn--ghost' : a.id === 'mercadolivre' ? 'btn-ml' : '') + '" href="' + a.auth + '">' + (on ? 'Reconectar' : 'Conectar ' + esc(a.name)) + '</a>' : '<a class="btn" target="_blank" rel="noopener" href="' + WA + encodeURIComponent('Olá! Quero conectar minha loja ' + a.name + ' na Stark.') + '">Solicitar conexão</a>') + '</div>';
        var acct = on ? '<dl class="ip-kv"><div><dt>Conta conectada</dt><dd>' + esc(ml.nickname || ml.name || '—') + '</dd></div><div><dt>Situação</dt><dd>Ativa</dd></div><div><dt>Recursos liberados</dt><dd>' + (a.id === 'shopee' ? 'Conexão da loja' : 'Anúncios, pedidos, perguntas') + '</dd></div></dl>' : '';
        var empty = on ? '' : '<h2 class="ip-h2">Conexões</h2><div class="ap2-empty"><svg class="ap2-iso" viewBox="0 0 120 110" width="120" height="110" fill="none" aria-hidden="true"><g class="ap2-base"><path d="M60 62l34 17-34 17-34-17z" stroke="currentColor" stroke-opacity=".45" stroke-width="1.2" fill="var(--soft)"/><path d="M26 79v8l34 17 34-17v-8" stroke="currentColor" stroke-opacity=".3" stroke-width="1.2"/><path class="ap2-run" d="M26 79l34-17 34 17" stroke="url(#ap2g)" stroke-width="1.6" stroke-linecap="round"/><path d="M60 72c-5-4-9-6-9-10a5 5 0 019-3 5 5 0 019 3c0 4-4 6-9 10z" transform="translate(0 4) scale(.9) translate(6 3)" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></g><g class="ap2-top3"><path d="M60 8l34 17-34 17-34-17z" stroke="currentColor" stroke-opacity=".4" stroke-width="1.2" stroke-dasharray="2 3" fill="var(--s1,#fff)"/><path d="M26 25v22l34 17 34-17V25" stroke="currentColor" stroke-opacity=".3" stroke-width="1.2" stroke-dasharray="2 3"/><ellipse cx="60" cy="25" rx="9" ry="4.5" stroke="currentColor" stroke-opacity=".4" stroke-width="1.2"/></g><defs><linearGradient id="ap2g" x1="0" x2="1"><stop offset="0" stop-color="#6C9BFF"/><stop offset="1" stop-color="#F0508A"/></linearGradient></defs></svg><b>Nenhuma conexão ainda</b><small>Conecte ' + esc(a.name) + ' para usar na sua operação.</small></div>';
        var cfg = top + acct + lead + empty + perms + steps + uses + '<p class="ip-fn">' + (live ? 'Seus dados ficam só na sua conta e são usados apenas para operar o seu catálogo, pedidos e atendimento.' : 'A conexão com ' + esc(a.name) + ' é liberada manualmente pela equipe da Stark.') + '</p>' + foot;
        var EXT = a.id !== 'mercadolivre' ? [] : [
          ['Atendimento', [
            ['auto', 'Resposta automática', 'A Stark responde perguntas dos compradores sozinha, com a ficha, estoque e frete do anúncio. Se não tiver certeza, deixa para você.', 'chat', null, 'Pro'],
            ['q', 'Perguntas dos compradores', 'Veja as perguntas pendentes com a resposta já sugerida e envie com um clique.', 'chat', '#atendimento'],
            ['rv', 'Avaliações dos produtos', 'Acompanhe os comentários e as notas dos compradores nos seus anúncios.', 'star', '#avaliacoes']]],
          ['Catálogo e anúncios', [
            ['imp', 'Importar anúncios da loja', 'Traga para o painel os anúncios que você já tem no Mercado Livre.', 'download', '#produtos'],
            ['stk', 'Estoque automático', 'Envia ao seu anúncio a quantidade disponível do fornecedor, para não vender o que acabou.', 'box', '#monitor'],
            ['prc', 'Monitor de preços', 'Avisa quando o custo do fornecedor muda e protege a sua margem.', 'chart', '#monitor']]],
          ['Vendas e entrega', [
            ['near', 'Fornecedor mais próximo', 'Em cada venda, sugere o fornecedor mais perto do comprador para entregar mais rápido.', 'pin', '#pedidos'],
            ['trk', 'Rastreamento de vendas', 'Acompanhe pedido, envio e código de rastreio, e salve o código do fornecedor.', 'truck', '#pedidos']]]
        ];
        var EI = { chat: '<path d="M5 6h14v9H9l-4 3V6z"/>', star: '<path d="M12 4l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8L12 4z"/>', download: '<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>', box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4V8zM4 8l8 4 8-4M12 12v8"/>', chart: '<path d="M5 19V9M12 19V5M19 19v-7"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2"/>', pin: '<path d="M12 21s6-5.5 6-11a6 6 0 10-12 0c0 5.5 6 11 6 11z"/><circle cx="12" cy="10" r="2"/>', truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>' };
        var ext = !EXT.length ? '<div class="ip-empty">Este aplicativo não inclui extensões.</div>' :
          '<div class="ex-top"><p>Recursos extras da Stark para o Mercado Livre. ' + (on ? 'Todos já estão liberados na sua conta.' : 'Conecte o Mercado Livre para usá-los.') + '</p></div>' +
          EXT.map(function (g) { return '<h2 class="ip-h2 ex-h">' + g[0] + '</h2><div class="ex-box">' + g[1].map(function (x) {
            var act = x[4] ? (on ? '<a class="btn btn--ghost btn--sm" href="' + x[4] + '">Abrir</a>' : '<span class="ex-lk">Requer conexão</span>') : (on ? '<button type="button" class="ex-sw" id="exauto" aria-label="Ativar ' + esc(x[1]) + '"></button>' : '<span class="ex-lk">Requer conexão</span>');
            return '<div class="ex-r"><span class="ex-i"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + EI[x[3]] + '</svg></span><div class="ex-t"><b>' + esc(x[1]) + (x[5] ? '<em>' + x[5] + '</em>' : '') + '</b><small>' + esc(x[2]) + '</small></div>' + act + '</div>'; }).join('') + '</div>'; }).join('');
        var about = '<h2 class="ip-h2" style="margin-top:0">Informações</h2><dl class="ip-info">' +
          '<div><dt>Versão</dt><dd>1.0.0</dd></div>' +
          '<div><dt>Suporte</dt><dd><a href="' + WA + encodeURIComponent('Olá! Preciso de ajuda com a integração ' + a.name + '.') + '" target="_blank" rel="noopener">Falar com a Stark no WhatsApp</a></dd></div>' +
          '<div><dt>Criado por</dt><dd>' + esc(a.dev) + '<br><a href="' + a.site + '" target="_blank" rel="noopener">Site da empresa ↗</a></dd></div>' +
          '<div><dt>Preços</dt><dd>Grátis para conectar. Incluído em todos os planos da Stark.</dd></div></dl>' +
          '<h2 class="ip-h2">Permissões</h2><ul class="ip-perm">' + a.perms.map(function (p, i) { return '<li><button type="button" aria-expanded="false" data-p="' + i + '"><span class="ip-ch">›</span><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></button><p hidden>' + esc(p[2]) + '</p></li>'; }).join('') + '</ul>';
        var body = tab === 'cfg' ? cfg : tab === 'ext' ? ext : about;
        m.innerHTML = '<a class="ip-back" href="#integracoes">‹ Aplicativos</a><div class="ip-hd ap2-hd">' + tile(a, 60) + '<div class="ip-hdt"><h1>' + esc(a.name) + '</h1><span class="ip-st ' + (on ? 'on' : live ? 'av' : '') + '">' + (live ? (on ? 'Conectado' : 'Disponível') : 'Em liberação') + '</span></div>' + menu + '</div>' +
          '<div class="ip-tabs ip-tabs2" role="tablist">' + [['cfg', 'Configurações do aplicativo'], ['ext', 'Extensões'], ['about', 'Sobre']].map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div class="ip-body">' + body + '</div>';
        m.querySelector('.ip-tabs2').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; render(); };
        var kb = m.querySelector('.ip-kbb'); if (kb) { var km = m.querySelector('.ip-km'); kb.onclick = function (e) { e.stopPropagation(); km.hidden = !km.hidden; kb.setAttribute('aria-expanded', !km.hidden); }; document.addEventListener('click', function h() { if (!m.isConnected) return document.removeEventListener('click', h); if (km && km.isConnected) { km.hidden = true; kb.setAttribute('aria-expanded', 'false'); } }); }
        var off = function () { if (!confirm('Desconectar ' + a.name + '? A conexão fica pausada até você reconectar.')) return; api(a.off, {}).then(function () { toast(a.name + ' desconectado'); ml = null; render(); }).catch(function (x) { toast(x.message); }); };
        ['#ipoff', '#ipoff2'].forEach(function (s) { var b = m.querySelector(s); if (b) b.onclick = off; });
        var ea = m.querySelector('#exauto'); if (ea) { api('/api/me').then(function (d) { if (d && d.account && d.account.auto_answer) ea.classList.add('on'); }).catch(function () {}); ea.onclick = function () { var v = !ea.classList.contains('on'); ea.disabled = true; api('/api/auto', { on: v }).then(function () { ea.classList.toggle('on', v); toast(v ? 'Resposta automática ligada' : 'Resposta automática desligada'); }).catch(function (x) { toast(x.message); }).then(function () { ea.disabled = false; }); }; }
        m.querySelectorAll('.ip-perm button').forEach(function (b) { b.onclick = function () { var p = b.nextElementSibling, open = p.hidden; p.hidden = !open; b.setAttribute('aria-expanded', open); b.querySelector('.ip-ch').style.transform = open ? 'rotate(90deg)' : ''; }; });
      }
      render();
      if (a.id === 'mercadolivre' || a.id === 'shopee') conns().then(function (c) { ml = a.id === 'shopee' ? c.shopee : c.ml; ok = a.id === 'shopee' ? c.shopeeOk : true; if (m.isConnected) render(); });
    };
  });
};
