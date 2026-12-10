(function(){
 'use strict';
 var d=document;
 /* barra superior */
 var tb=d.getElementById('tb');
 function sc(){tb.classList.toggle('tbs',window.scrollY>40)}
 sc();window.addEventListener('scroll',sc,{passive:true});
 /* reveal */
 var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12}):null;
 d.querySelectorAll('.rv').forEach(function(el){io?io.observe(el):el.classList.add('in')});
 /* animações de rolagem */
 var spg=d.getElementById('spg'),stc=d.getElementById('stkc'),hero=d.getElementById('inicio'),fin=d.querySelector('.fin'),tk=false;
 function onS(){tk=false;var h=d.documentElement.scrollHeight-innerHeight;spg.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')';
  var show=hero&&scrollY>hero.offsetHeight*.7&&fin&&fin.getBoundingClientRect().top>innerHeight*.6;stc.classList.toggle('on',!!show)}
 window.addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(onS)}},{passive:true});onS();
 function stag(sel){d.querySelectorAll(sel).forEach(function(el,i){el.classList.add('rv');el.style.setProperty('--d',(i%4)*90+'ms');if(io)io.observe(el)})}
 stag('.sc');stag('.fb-card');stag('.faq details');
 var pl=d.getElementById('plans');
 if(pl&&'MutationObserver' in window)new MutationObserver(function(){pl.querySelectorAll('.pl:not(.rv)').forEach(function(el,i){el.classList.add('rv');el.style.setProperty('--d',i*110+'ms');if(io)io.observe(el)})}).observe(pl,{childList:true});
 /* vsl */
 var v=d.getElementById('v'),vb=d.getElementById('vb'),h=d.querySelector('.hint');
 function hint(){if(h)h.textContent=v.muted?'Toque no vídeo para ouvir':'Toque no vídeo para silenciar'}
 function tog(){v.muted=!v.muted;if(v.paused)v.play().catch(function(){});v.setAttribute('aria-label',v.muted?'Vídeo sem som. Toque para ativar o som':'Vídeo com som. Toque para silenciar');hint()}
 v.onclick=tog;
 function arm(){var ev=['pointerdown','touchstart','keydown'];function go(e){if(e&&e.target===v)return;v.muted=false;v.volume=1;v.play().then(hint).catch(function(){});off()}function off(){ev.forEach(function(n){d.removeEventListener(n,go,true)})}ev.forEach(function(n){d.addEventListener(n,go,true)})}
 v.muted=false;v.volume=1;
 var pp=v.play();
 if(pp&&pp.then){pp.then(hint).catch(function(){v.muted=true;v.play().catch(function(){});hint();arm()})}else{hint()}
 v.addEventListener('timeupdate',function(){if(v.duration)vb.style.width=(v.currentTime/v.duration*100)+'%'});
 /* calculadora do passo 3 (exemplo) */
 var rg=d.getElementById('rg'),pv=d.getElementById('pv'),lv=d.getElementById('lv');
 function f(n){return n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}
 function calc(){var p=+rg.value;pv.textContent='R$ '+f(p);lv.textContent='R$ '+f(p*0.84-41.2)}
 if(rg){rg.addEventListener('input',calc);calc()}
 /* feedbacks */
 var sec=d.getElementById('feedbacks'),tr=d.getElementById('fbt');
 fetch('/feedbacks.json').then(function(r){return r.json()}).then(function(list){
  if(!list||!list.length)return;
  var esc=function(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  tr.innerHTML=list.map(function(x){var n=Math.max(1,Math.min(5,x.nota||5));
   return '<article class="fb-card"><span class="st" aria-label="Nota '+n+' de 5">'+'★'.repeat(n)+'</span><p>“'+esc(x.texto)+'”</p><footer>'+(x.foto?'<img class="av" src="'+esc(x.foto)+'" alt="Foto de '+esc(x.nome)+'" width="44" height="44" loading="lazy">':'<span class="av">'+esc((x.nome||'?').charAt(0))+'</span>')+'<div><b>'+esc(x.nome)+'</b><small>'+esc(x.info||'')+'</small></div></footer></article>'}).join('');
  sec.hidden=false;stag('.fb-card');
  var cards=[].slice.call(tr.children),dots=d.getElementById('fbd'),cur=0,timer;
  dots.innerHTML=cards.map(function(){return '<i></i>'}).join('');
  function mark(){[].forEach.call(dots.children,function(x,n){x.classList.toggle('on',n===cur)})}
  function show(i){cur=(i+cards.length)%cards.length;tr.scrollLeft=cards[cur].offsetLeft-tr.offsetLeft;mark()}
  tr.addEventListener('scroll',function(){var w=cards[0].offsetWidth+20;cur=Math.min(cards.length-1,Math.round(tr.scrollLeft/w));mark()});
  function reset(){clearInterval(timer);if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;timer=setInterval(function(){if(!d.hidden&&sec.getBoundingClientRect().top<innerHeight&&sec.getBoundingClientRect().bottom>0)show(cur+1)},5500)}
  d.getElementById('fbp').onclick=function(){show(cur-1);reset()};d.getElementById('fbn').onclick=function(){show(cur+1);reset()};
  mark();reset();
  ['pointerdown','mouseenter','focusin'].forEach(function(e){tr.addEventListener(e,function(){clearInterval(timer)})});
  ['pointerup','mouseleave','focusout'].forEach(function(e){tr.addEventListener(e,reset)});
 }).catch(function(){});
 /* sessão */
 var va=d.getElementById('vauth');
 fetch('/api/session',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(x){
  if(!x||!x.account)return;
  var on=x.subscription&&x.subscription.active&&x.account.quiz_done,qd=!!x.account.quiz_done;
  var lb=on?'Meu painel':qd?'Escolher plano':'Continuar cadastro',href=on?'/painel/':'/comecar/';
  if(va)va.style.display='none';
  d.querySelectorAll('[data-go]').forEach(function(a){a.href=href;a.firstChild.nodeValue=lb});
  if(on){var s=d.getElementById('planos');if(s)s.remove();d.querySelectorAll('a[href="#planos"]').forEach(function(a){a.remove()})}
 }).catch(function(){});
})();
