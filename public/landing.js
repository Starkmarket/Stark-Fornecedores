(function () {
  'use strict';
  var form = document.getElementById('landing-calculator');
  var result = document.getElementById('landing-result');
  var currency = function (n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  function calculate() {
    if (!form.checkValidity()) { result.textContent = 'Preencha os campos com valores válidos.'; return; }
    var cost = form.elements.cost.valueAsNumber + form.elements.shipping.valueAsNumber + form.elements.fixed.valueAsNumber;
    var fees = form.elements.fees.valueAsNumber, margin = form.elements.margin.valueAsNumber;
    if (fees + margin >= 100) { result.textContent = 'Taxas e margem devem somar menos de 100%.'; return; }
    var price = Math.ceil(cost / (1 - (fees + margin) / 100) * 100) / 100;
    result.innerHTML = '<small>Preço de venda sugerido</small><strong>' + currency(price) + '</strong><p>Lucro estimado: <b>' + currency(price * (1 - fees / 100) - cost) + '</b> por venda.</p>';
    result.classList.remove('flash');
    requestAnimationFrame(function () { result.classList.add('flash'); });
  }
  form.addEventListener('input', calculate);
  form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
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
  document.querySelector('#passo .lp-stage>div').append(journey);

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
  var ids = ['inicio', 'faz', 'passo', 'calculadora', 'avaliacoes', 'painel', 'planos', 'faq', 'final'];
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
  }, { threshold: 0.35 });
  secs.forEach(function (s) { io.observe(s); });
})();
