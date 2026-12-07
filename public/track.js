/* Meta Pixel (STARK DROP) + UTMify. UTMify pixel: preencher UTMIFY_PIXEL_ID abaixo. */
(function () {
  var PIXEL_ID = '1124373093927962';
  var UTMIFY_PIXEL_ID = '6b0631dc709f076d9e3a81ec'; // pixel STARK no painel UTMify
  function load(src, attrs) { var s = document.createElement('script'); s.async = true; s.src = src; for (var k in (attrs || {})) s.setAttribute(k, attrs[k]); document.head.appendChild(s); }

  /* Meta Pixel */
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');

  /* Eventos: Lead ao clicar em Começar; InitiateCheckout na página de cadastro/plano */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="/comecar"], a[href*="/api/auth/google"]');
    if (a) fbq('track', 'Lead');
  }, true);
  if (/^\/comecar\/?/.test(location.pathname)) fbq('track', 'InitiateCheckout');

  /* UTMify: repassa UTMs (utm_*, src, sck) entre páginas */
  load('https://cdn.utmify.com.br/scripts/utms/latest.js', { 'data-utmify-prevent-xcod-sck': '', 'data-utmify-prevent-subids': '' });
  if (UTMIFY_PIXEL_ID) { window.pixelId = UTMIFY_PIXEL_ID; load('https://cdn.utmify.com.br/scripts/pixel/pixel.js'); }
})();
