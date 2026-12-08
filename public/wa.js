(function () {
  'use strict';
  if (document.getElementById('wa-float')) return;
  var URL = 'https://www.instagram.com/starkdropi/';
  var css = '.wa-fab{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(20px,calc(12px + env(safe-area-inset-bottom)));z-index:60;display:flex;align-items:center;gap:12px;font-family:Inter,system-ui,sans-serif;text-decoration:none}' +
    '.wa-pill{display:inline-flex;align-items:center;height:48px;padding:0 20px;border-radius:999px;background:rgba(18,18,18,.96);border:1px solid #2c2c2c;color:#fff;font-size:15px;font-weight:600;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.28);transition:border-color .15s}' +
    '.wa-btn{position:relative;display:flex;align-items:center;justify-content:center;flex:none;width:64px;height:64px;border-radius:50%;background:#fff;border:1px solid #e3e8ef;box-shadow:0 8px 24px rgba(0,0,0,.28);transition:transform .15s}' +
    '.wa-btn svg{width:30px;height:30px;display:block}' +
    '.wa-fab:hover .wa-btn{transform:translateY(-1px)}.wa-fab:hover .wa-pill{border-color:#555}' +
    '.wa-fab:focus-visible{outline:2px solid #fff;outline-offset:4px;border-radius:999px}' +
    '@media(max-width:819px){.wa-fab{bottom:calc(84px + env(safe-area-inset-bottom))}}' +
    '@media(max-width:420px){.wa-pill{height:42px;padding:0 14px;font-size:13.5px}.wa-btn{width:56px;height:56px}}' +
    '@media(prefers-reduced-motion:reduce){.wa-btn,.wa-pill{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var d = document.createElement('a'); d.className = 'wa-fab'; d.id = 'wa-float';
  d.href = URL; d.target = '_blank'; d.rel = 'noopener'; d.setAttribute('aria-label', 'Dúvidas? Fale com nossa equipe no Instagram');
  d.innerHTML = '<span class="wa-pill">Dúvidas? Fale com nossa equipe</span><span class="wa-btn"><svg viewBox="0 0 24 24" fill="none" stroke="#0a0a0a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#0a0a0a" stroke="none"/></svg></span>';
  document.body.appendChild(d);
})();
