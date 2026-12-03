/* Aparência do painel: modo (claro, escuro, automático) e fundo (Padrão, Azul, Aurora, Poente). Aplica antes da primeira pintura. */
(function () {
  var K = 'stark-th', root = document.documentElement, mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  var BG = [['none', 'Padrão'], ['azul', 'Azul'], ['aurora', 'Aurora'], ['poente', 'Poente']];
  function read() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function write(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function dark(m) { return m === 'dark'; }
  function apply() {
    var s = read(), d = dark(s.mode || 'light'), b = s.bg || 'none';
    root.setAttribute('data-th', d ? 'dark' : 'light');
    root.removeAttribute('data-pbg');
    var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = d ? '#0B0B0C' : '#FAFAFA';
  }
  try { if (localStorage.getItem('stark-sc') === '1') root.classList.add('sbc'); } catch (e) {}
  apply(); if (mq && mq.addEventListener) mq.addEventListener('change', apply);
  function set(p) { var s = read(); for (var k in p) s[k] = p[k]; write(s); apply(); }
  var SUN = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>';
  var AUTO = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
  window.starkTheme = {
    set: set, read: read,
    render: function (el) {
      var s = read(), mode = s.mode || 'light', bg = s.bg || 'none';
      el.innerHTML = '<section class="ap"><div class="ap-h"><b>Aparência</b><span>Escolha o modo do painel. Fica salvo neste aparelho.</span></div>' +
        '<div class="ap-l">Modo</div><div class="ap-m" role="radiogroup" aria-label="Modo">' + [['light', 'Claro', SUN], ['dark', 'Escuro', MOON]].map(function (m) { return '<button type="button" role="radio" aria-checked="' + (m[0] === mode) + '" class="' + (m[0] === mode ? 'on' : '') + '" data-m="' + m[0] + '">' + m[2] + m[1] + '</button>'; }).join('') + '</div>' +
        '</section>';
      el.onclick = function (e) { var m = e.target.closest('[data-m]'), b = e.target.closest('[data-b]'); if (m) set({ mode: m.dataset.m }); else if (b) set({ bg: b.dataset.b }); else return; window.starkTheme.render(el); };
    }
  };
})();
