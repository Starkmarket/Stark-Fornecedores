/* Meta Pixel (STARK DROP) + UTMify. UTMify pixel: preencher UTMIFY_PIXEL_ID abaixo. */
(function () {
  var PIXEL_ID = '1124373093927962';
  var UTMIFY_PIXEL_ID = '6b1878b6a0cf846eeb7a16e5'; // pixel UTMify da landing
  function load(src, attrs) { var s = document.createElement('script'); s.async = true; s.src = src; for (var k in (attrs || {})) s.setAttribute(k, attrs[k]); document.head.appendChild(s); }

  /* Meta Pixel */
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');

  /* Eventos (funil): ViewContent (viu planos) > Lead (clicou em começar) > CompleteRegistration (criou conta)
     > InitiateCheckout (abriu o pagamento) > AddPaymentInfo (enviou o pagamento) > Purchase (pago).
     Purchase leva eventID igual ao do servidor (API de Conversões) para o Meta deduplicar. */
  function ck(n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  window.stkFb = function () {
    var fbc = ck('_fbc'), id = (location.search.match(/[?&]fbclid=([^&]+)/) || [])[1];
    if (!fbc && id) fbc = 'fb.1.' + Date.now() + '.' + id;
    return { fbp: ck('_fbp'), fbc: fbc };
  };
  var sent = {};
  window.stkTrack = function (ev, data, id, once) {
    try {
      if (once) { if (sent[ev]) return; sent[ev] = 1; }
      if (id) fbq('track', ev, data || {}, { eventID: id }); else fbq('track', ev, data || {});
    } catch (e) { /* pixel bloqueado */ }
  };
  var onFlow = /^\/comecar\/?/.test(location.pathname);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="/comecar"], a[href*="/api/auth/google"]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf('/api/auth/google') >= 0 && !onFlow) return; /* Google fora do cadastro é login, não lead */
    window.stkTrack('Lead', { content_name: (a.textContent || '').trim().slice(0, 40) }, null, true);
  }, true);
  if (onFlow) fbq('trackCustom', 'CadastroAberto');
  document.addEventListener('DOMContentLoaded', function () {
    var pl = document.getElementById('planos');
    if (pl && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { window.stkTrack('ViewContent', { content_name: 'Planos', content_category: 'landing' }, null, true); io.disconnect(); } }, { threshold: 0.35 });
      io.observe(pl);
    }
  });

  /* UTMify: repassa UTMs (utm_*, src, sck) entre páginas */
  load('https://cdn.utmify.com.br/scripts/utms/latest.js', { 'data-utmify-prevent-xcod-sck': '', 'data-utmify-prevent-subids': '' });
  if (UTMIFY_PIXEL_ID) { window.pixelId = UTMIFY_PIXEL_ID; load('https://cdn.utmify.com.br/scripts/pixel/pixel.js'); }
})();
