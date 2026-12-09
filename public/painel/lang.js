/* Botão de idioma no rodapé do menu (no lugar da engrenagem). Hoje só o português está disponível. */
(function () {
  var BR = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#1FA34A"/><path d="M10 3.4l6.6 6.6-6.6 6.6L3.4 10z" fill="#FFD83A"/><circle cx="10" cy="10" r="3.1" fill="#2556C8"/></svg>';
  var US = '<svg viewBox="0 0 20 20" aria-hidden="true"><defs><clipPath id="lgu"><circle cx="10" cy="10" r="10"/></clipPath></defs><g clip-path="url(#lgu)"><rect width="20" height="20" fill="#fff"/><path d="M0 1.4h20M0 4.3h20M0 7.1h20M0 10h20M0 12.9h20M0 15.7h20M0 18.6h20" stroke="#D6313F" stroke-width="1.45"/><rect width="10" height="10.8" fill="#27408B"/></g></svg>';
  var ES = '<svg viewBox="0 0 20 20" aria-hidden="true"><defs><clipPath id="lge"><circle cx="10" cy="10" r="10"/></clipPath></defs><g clip-path="url(#lge)"><rect width="20" height="20" fill="#C8202F"/><rect y="5" width="20" height="10" fill="#F6C21B"/></g></svg>';
  var CHK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var CH = '<svg class="lg-c" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

  var LG = [['pt', 'PT', 'Português (Brasil)', BR], ['en', 'EN', 'English', US], ['es', 'ES', 'Español', ES]];
  function cur() { return (window.starkI18n && window.starkI18n.lang) || 'pt'; }
  function html() {
    var c = cur(), it = LG.filter(function (x) { return x[0] === c; })[0] || LG[0];
    return '<button type="button" class="lg-b" id="lgb" aria-haspopup="true" aria-expanded="false" aria-label="Idioma: ' + it[2] + '"><i class="lg-f">' + it[3] + '</i><span>' + it[1] + '</span>' + CH + '</button>' +
      '<div class="lg-p" id="lgp" role="menu" aria-label="Idioma" hidden>' + LG.map(function (x) {
        var on = x[0] === c;
        return '<button type="button" class="lg-i' + (on ? ' on' : '') + '" role="menuitemradio" aria-checked="' + on + '" data-l="' + x[0] + '"><i class="lg-f">' + x[3] + '</i><span>' + x[2] + '</span>' + (on ? CHK : '') + '</button>';
      }).join('') + '</div>';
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
      var l = it.getAttribute('data-l'); close();
      if (l !== cur() && window.starkI18n) window.starkI18n.set(l);
    };
    if (!window.__lgDoc) { window.__lgDoc = 1; document.addEventListener('click', function () { var x = document.getElementById('lgp'); if (x) x.hidden = true; var y = document.getElementById('lgb'); if (y) y.setAttribute('aria-expanded', 'false'); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var x = document.getElementById('lgp'); if (x) x.hidden = true; } }); }
  }
  window.starkLang = { html: html, bind: bind };
})();
