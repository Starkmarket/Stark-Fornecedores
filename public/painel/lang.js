/* Botão de idioma no rodapé do menu (no lugar da engrenagem). Hoje só o português está disponível. */
(function () {
  var BR = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#1FA34A"/><path d="M10 3.4l6.6 6.6-6.6 6.6L3.4 10z" fill="#FFD83A"/><circle cx="10" cy="10" r="3.1" fill="#2556C8"/></svg>';
  var US = '<svg viewBox="0 0 20 20" aria-hidden="true"><defs><clipPath id="lgu"><circle cx="10" cy="10" r="10"/></clipPath></defs><g clip-path="url(#lgu)"><rect width="20" height="20" fill="#fff"/><path d="M0 1.4h20M0 4.3h20M0 7.1h20M0 10h20M0 12.9h20M0 15.7h20M0 18.6h20" stroke="#D6313F" stroke-width="1.45"/><rect width="10" height="10.8" fill="#27408B"/></g></svg>';
  var ES = '<svg viewBox="0 0 20 20" aria-hidden="true"><defs><clipPath id="lge"><circle cx="10" cy="10" r="10"/></clipPath></defs><g clip-path="url(#lge)"><rect width="20" height="20" fill="#C8202F"/><rect y="5" width="20" height="10" fill="#F6C21B"/></g></svg>';
  var CHK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var CH = '<svg class="lg-c" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

  function html() {
    return '<button type="button" class="lg-b" id="lgb" aria-haspopup="true" aria-expanded="false" aria-label="Idioma: Português"><i class="lg-f">' + BR + '</i><span>PT</span>' + CH + '</button>' +
      '<div class="lg-p" id="lgp" role="menu" aria-label="Idioma" hidden>' +
      '<button type="button" class="lg-i on" role="menuitemradio" aria-checked="true"><i class="lg-f">' + BR + '</i><span>Português (Brasil)</span>' + CHK + '</button>' +
      '<button type="button" class="lg-i" role="menuitemradio" aria-checked="false" data-soon="1"><i class="lg-f">' + US + '</i><span>English</span><em>Em breve</em></button>' +
      '<button type="button" class="lg-i" role="menuitemradio" aria-checked="false" data-soon="1"><i class="lg-f">' + ES + '</i><span>Español</span><em>Em breve</em></button></div>';
  }
  function bind() {
    document.querySelectorAll('body>#lgp').forEach(function (x) { x.remove(); });
    var b = document.getElementById('lgb'), p = document.getElementById('lgp'); if (!b || !p) return;
    document.body.appendChild(p);
    var close = function () { p.hidden = true; b.setAttribute('aria-expanded', 'false'); };
    b.onclick = function (e) {
      e.stopPropagation(); var open = p.hidden; p.hidden = !open; b.setAttribute('aria-expanded', String(open));
      if (open) { var r = b.getBoundingClientRect(); p.style.left = Math.max(12, Math.min(r.left, innerWidth - 232)) + 'px'; p.style.bottom = (innerHeight - r.top + 8) + 'px'; }
    };
    p.onclick = function (e) {
      e.stopPropagation(); var it = e.target.closest('.lg-i'); if (!it) return;
      if (it.getAttribute('data-soon')) { var em = it.querySelector('em'); if (em) { em.textContent = 'Estamos traduzindo'; setTimeout(function () { em.textContent = 'Em breve'; }, 1800); } return; }
      close();
    };
    if (!window.__lgDoc) { window.__lgDoc = 1; document.addEventListener('click', function () { var x = document.getElementById('lgp'); if (x) x.hidden = true; var y = document.getElementById('lgb'); if (y) y.setAttribute('aria-expanded', 'false'); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var x = document.getElementById('lgp'); if (x) x.hidden = true; } }); }
  }
  window.starkLang = { html: html, bind: bind };
})();
