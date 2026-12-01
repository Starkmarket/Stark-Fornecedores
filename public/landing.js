(function () {
  'use strict';
  var form = document.getElementById('landing-calculator');
  var result = document.getElementById('landing-result');
  var currency = function (n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  function calculate() {
    if (!form || !result) return;
    if (!form.checkValidity()) { result.textContent = 'Preencha os campos com valores válidos.'; return; }
    var cost = form.elements.cost.valueAsNumber + form.elements.shipping.valueAsNumber + form.elements.fixed.valueAsNumber;
    var fees = form.elements.fees.valueAsNumber, margin = form.elements.margin.valueAsNumber;
    if (fees + margin >= 100) { result.textContent = 'Taxas e margem devem somar menos de 100%.'; return; }
    var price = Math.ceil(cost / (1 - (fees + margin) / 100) * 100) / 100;
    result.innerHTML = '<small>Preço de venda sugerido</small><strong>' + currency(price) + '</strong><p>Lucro estimado: <b>' + currency(price * (1 - fees / 100) - cost) + '</b> por venda.</p>';
    result.classList.remove('flash');
    requestAnimationFrame(function () { result.classList.add('flash'); });
  }
  if (form) {
  form.addEventListener('input', calculate);
  form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
  }
  calculate();

  var root = document.querySelector('.landing-content');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var grid = document.querySelector('.lp-features');
  var cards = Array.from(grid.children);
  var controls = document.createElement('div');
  controls.className = 'lp-swipe-controls';
  controls.innerHTML = '<span>Explore os recursos →</span><div class="lp-swipe-dots">' + cards.map(function (_, i) { return '<button type="button" aria-label="Ver recurso ' + (i + 1) + '" aria-pressed="' + (i === 0) + '"></button>'; }).join('') + '</div>';
  grid.after(controls);
  grid.setAttribute('aria-label', 'Recursos da Stark');
  grid.setAttribute('tabindex', '0');
  var dots = Array.from(controls.querySelectorAll('button'));
  dots.forEach(function (button, i) { button.addEventListener('click', function () { grid.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: reduce.matches ? 'instant' : 'smooth' }); }); });
  grid.addEventListener('scroll', function () {
    var nearest = 0, distance = Infinity;
    cards.forEach(function (card, i) { var d = Math.abs(card.getBoundingClientRect().left - grid.getBoundingClientRect().left); if (d < distance) { nearest = i; distance = d; } });
    dots.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === nearest)); });
  }, { passive: true });

  var journey = document.createElement('div');
  journey.className = 'lp-journey';
  journey.innerHTML = '<div class="lp-journey-top"><strong>Do pedido à entrega</strong><span class="lp-live">Acompanhamento</span></div><div class="lp-journey-steps">' + ['Pago', 'Encaminhado', 'A caminho', 'Entregue'].map(function (s, i) { return '<div><i style="--delay:' + (i * 450) + 'ms"></i>' + s + '</div>'; }).join('') + '</div><p class="lp-caption">Etapas ilustrativas. Os status reais vêm dos seus pedidos.</p>';
  var jt = document.querySelector('#passo .lp-stage>div'); if (jt) jt.append(journey);

  if ('IntersectionObserver' in window) {
    var elements = root.querySelectorAll('.lp-heading,.lp-feature,.lp-stage>div,.lp-preview,.lp-review article,.lp-quiz,.lp-journey');
    elements.forEach(function (el) { el.classList.add('lp-reveal'); });
    root.classList.add('lp-motion');
    var reveal = new IntersectionObserver(function (entries) { entries.forEach(function (entry) { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); reveal.unobserve(entry.target); } }); }, { threshold: 0.12 });
    elements.forEach(function (el) { reveal.observe(el); });
  }
  var progress = document.createElement('div');
  progress.className = 'lp-scroll-progress'; progress.setAttribute('aria-hidden', 'true'); progress.innerHTML = '<i></i>'; document.body.append(progress);
  var scheduled = false;
  function updateProgress() {
    scheduled = false;
    var top = root.getBoundingClientRect().top + window.scrollY;
    var fraction = Math.max(0, Math.min(1, (window.scrollY - top) / Math.max(1, root.scrollHeight - window.innerHeight)));
    progress.classList.toggle('on', window.scrollY >= top - 60);
    progress.firstElementChild.style.transform = 'scaleX(' + fraction + ')';
  }
  window.addEventListener('scroll', function () { if (!scheduled) { scheduled = true; requestAnimationFrame(updateProgress); } }, { passive: true });
  window.addEventListener('resize', updateProgress); updateProgress();
})();

(function () {
  var secs = Array.prototype.slice.call(document.querySelectorAll('.vsl, .landing-content > section.sec'));
  if (!secs.length) return;
  var ids = ['inicio', 'faz', 'demo', 'operacao', 'feedbacks', 'planos', 'faq', 'final'];
  secs.forEach(function (s, i) {
    if (!s.id) s.id = ids[i] || 's' + i;
    Array.prototype.forEach.call(s.querySelectorAll(':scope > .wrap > *'), function (c, k) { c.style.setProperty('--k', k); });
  });
  var rail = document.createElement('nav');
  rail.className = 'rail';
  rail.setAttribute('aria-label', 'Áreas da página');
  rail.innerHTML = secs.map(function (s, i) { return '<a href="#' + s.id + '" aria-label="Área ' + (i + 1) + '"></a>'; }).join('');
  document.body.appendChild(rail);
  var dots = rail.children;
  if (!('IntersectionObserver' in window)) { secs.forEach(function (s) { s.classList.add('seen'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('seen');
      var i = secs.indexOf(e.target);
      Array.prototype.forEach.call(dots, function (d, n) { d.classList.toggle('on', n === i); });
    });
  }, { threshold: 0, rootMargin: '0px 0px -25% 0px' });
  secs.forEach(function (s) { io.observe(s); });
})();

(function () {
  var sec = document.getElementById('feedbacks'), tr = document.getElementById('fbt');
  if (!sec || !tr) return;
  fetch('/feedbacks.json').then(function (r) { return r.json(); }).then(function (list) {
    if (!list || !list.length) return;
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    tr.innerHTML = list.map(function (f) {
      var n = Math.max(1, Math.min(5, f.nota || 5));
      return '<article class="fb-card"><span class="st" aria-label="Nota ' + n + ' de 5">' + '★'.repeat(n) + '</span><p>“' + esc(f.texto) + '”</p>' + (f.exemplo ? '<span class="ex">Exemplo: substitua por depoimento real</span>' : '') + '<footer>' + (f.foto ? '<img class="av" src="' + esc(f.foto) + '" alt="Foto de ' + esc(f.nome) + '" width="44" height="44" loading="lazy">' : '<span class="av">' + esc((f.nome || '?').charAt(0)) + '</span>') + '<div><b>' + esc(f.nome) + '</b><small>' + esc(f.info || '') + '</small></div></footer></article>';
    }).join('');
    sec.hidden = false;
    var cards = Array.prototype.slice.call(tr.children), dots = document.getElementById('fbd'), cur = 0, timer;
    dots.innerHTML = cards.map(function () { return '<i></i>'; }).join('');
    function show(i) { cur = (i + cards.length) % cards.length; tr.scrollTo({ left: cards[cur].offsetLeft - tr.offsetLeft, behavior: 'smooth' }); mark(); }
    function mark() { Array.prototype.forEach.call(dots.children, function (d, n) { d.classList.toggle('on', n === cur); }); }
    tr.addEventListener('scroll', function () { var w = cards[0].offsetWidth + 16; cur = Math.min(cards.length - 1, Math.round(tr.scrollLeft / w)); mark(); });
    document.getElementById('fbp').onclick = function () { show(cur - 1); reset(); };
    document.getElementById('fbn').onclick = function () { show(cur + 1); reset(); };
    function reset() { clearInterval(timer); if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; timer = setInterval(function () { show(cur + 1); }, 5500); }
    mark(); reset();
    ['pointerdown','mouseenter','focusin'].forEach(function (e) { tr.addEventListener(e, function () { clearInterval(timer); }); });
    ['pointerup','mouseleave','focusout'].forEach(function (e) { tr.addEventListener(e, reset); });
  }).catch(function () {});
})();
