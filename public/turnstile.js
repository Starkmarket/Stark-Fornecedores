/* Anti-bot: só aparece se o servidor tiver o Turnstile configurado. A verificação de verdade é no servidor. */
window.starkBot = (function () {
  var token = '', cfg = null, scriptReady = null;
  function script() {
    if (scriptReady) return scriptReady;
    scriptReady = new Promise(function (ok) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.onload = ok; s.onerror = ok;
      document.head.appendChild(s);
    });
    return scriptReady;
  }
  function config() {
    if (cfg) return cfg;
    cfg = fetch('/api/security/config').then(function (r) { return r.json(); }).catch(function () { return {}; });
    return cfg;
  }
  return {
    mount: function (box) {
      token = '';
      return config().then(function (c) {
        if (!c || !c.turnstile || !box) return;
        return script().then(function () {
          if (!window.turnstile) return;
          window.turnstile.render(box, { sitekey: c.turnstile, theme: 'light', callback: function (t) { token = t; }, 'expired-callback': function () { token = ''; }, 'error-callback': function () { token = ''; } });
        });
      });
    },
    token: function () { return token; },
    reset: function () { token = ''; try { window.turnstile && window.turnstile.reset(); } catch (e) {} },
  };
})();
