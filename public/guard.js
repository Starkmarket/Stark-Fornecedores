/* Trava de domínio: se esta página for copiada e hospedada em outro endereço, volta para o site oficial. */
(function () {
  var h = location.hostname;
  if (h === 'starkdrop.online' || h === 'www.starkdrop.online' || h === 'localhost' || h === '127.0.0.1' || /\.workers\.dev$/.test(h)) return;
  try { document.documentElement.style.display = 'none'; } catch (e) {}
  location.replace('https://starkdrop.online' + location.pathname);
})();
