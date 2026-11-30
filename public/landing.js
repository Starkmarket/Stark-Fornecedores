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
  }
  form.addEventListener('input', calculate);
  form.addEventListener('submit', function (e) { e.preventDefault(); calculate(); });
  calculate();
})();
