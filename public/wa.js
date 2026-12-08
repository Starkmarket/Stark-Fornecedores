(function () {
  'use strict';
  if (document.getElementById('wa-float')) return;
  var URL = 'https://wa.me/5511918270427?text=' + encodeURIComponent('Olá! Vim pelo site da Stark e quero tirar uma dúvida.');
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
  d.href = URL; d.target = '_blank'; d.rel = 'noopener'; d.setAttribute('aria-label', 'Dúvidas? Fale com nossa equipe no WhatsApp');
  d.innerHTML = '<span class="wa-pill">Dúvidas? Fale com nossa equipe</span><span class="wa-btn"><svg viewBox="0 0 24 24" fill="#25D366" fill-rule="evenodd" aria-hidden="true"><path d="M12.05 0C5.5 0 .16 5.34.157 11.89c0 2.1.547 4.14 1.588 5.95L.057 24l6.305-1.654a11.88 11.88 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.82 11.82 0 0012.05 0z M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg></span>';
  document.body.appendChild(d);
})();
