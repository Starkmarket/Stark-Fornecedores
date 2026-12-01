(function () {
  var container = document.getElementById('plans');
  if (!container) return;
  var escape = function (value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  fetch('/api/plans').then(function (response) {
    if (!response.ok) throw new Error('Plans unavailable');
    return response.json();
  }).then(function (data) {
    if (!Array.isArray(data.plans) || !data.plans.length) throw new Error('No plans');
    container.innerHTML = data.plans.map(function (plan) {
      var price = (plan.price_cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      var capacity = plan.max_products ? '<strong>' + escape(plan.max_products) + '</strong> produtos no catálogo' : '<strong>Sem limite</strong> de produtos';
      var features = (plan.details || []).slice(1);

      return '<article class="pl' + (plan.highlight ? ' hl' : '') + '" aria-label="Plano ' + escape(plan.name) + '">' +
        '<div class="plan-heading"><h3>' + escape(plan.name) + '</h3>' + (plan.highlight ? '<span class="plan-badge">Mais vendido</span>' : '') + '</div>' +
        '<p class="plan-tagline">' + escape(plan.tagline || '') + '</p>' +
        '<div class="pr"><span class="plan-currency">R$</span> ' + escape(price) + '<small>/mês</small></div>' +
        '<div class="plan-capacity">' + capacity + '<small>Inclui produtos publicados e rascunhos</small></div>' +
        '<a class="btn" href="/comecar?plano=' + encodeURIComponent(plan.id) + '">Começar com ' + escape(plan.name) + '<span aria-hidden="true">↗</span></a>' +
        '<div class="plan-included"><p>' + (plan.id === 'start' ? 'Incluído' : 'Tudo isto, e mais') + '</p><ul>' + features.map(function (feature) { return '<li>' + escape(feature) + '</li>'; }).join('') + '</ul></div></article>';
    }).join('');
  }).catch(function () {
    container.innerHTML = '<p class="note">Não foi possível carregar os planos. <a href="/comecar/">Consultar planos no cadastro</a></p>';
  });
})();
