(function () {
  'use strict';
  if (document.getElementById('wa-float')) return;
  var URL = 'https://www.instagram.com/starkdropi/';
  var css = '.wa-fab{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,calc(10px + env(safe-area-inset-bottom)));z-index:60;display:flex;align-items:center;font-family:Inter,system-ui,sans-serif;text-decoration:none}' +
    '.wa-btn{position:relative;display:flex;align-items:center;justify-content:center;flex:none;width:56px;height:56px;border-radius:50%;background:#fff;border:1px solid #e3e8ef;box-shadow:0 8px 24px rgba(0,0,0,.28);transition:transform .15s}' +
    '.wa-btn svg{width:28px;height:28px;display:block}' +
    '.wa-fab:hover .wa-btn{transform:translateY(-1px)}' +
    '.wa-fab:focus-visible{outline:2px solid #fff;outline-offset:4px;border-radius:999px}' +
    '@media(max-width:420px){.wa-btn{width:52px;height:52px}.wa-btn svg{width:26px;height:26px}}' +
    '@media(prefers-reduced-motion:reduce){.wa-btn{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var d = document.createElement('a'); d.className = 'wa-fab'; d.id = 'wa-float';
  d.href = URL; d.target = '_blank'; d.rel = 'noopener'; d.setAttribute('aria-label', 'Fale com a gente no Instagram');
  d.innerHTML = '<span class="wa-btn"><svg viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#2563EB" stroke="none"/></svg></span>';
  document.body.appendChild(d);
})();
