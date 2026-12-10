(function(){
 var $=function(s,r){return (r||document).querySelector(s)};
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 var brl=function(c){return (c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})};
 var S={rec:'',i:0,niche:'',ml:'',pick:'',publish:'',care:'',goal:'',plan:new URLSearchParams(location.search).get('plano')||'pro',method:'pix',plans:[],logged:false,googleEnabled:false,googleProfile:null};
 var STEPS=['niche','ml','pick','publish','care','goal','summary','account','plan','pay'];
 try{var saved=JSON.parse(sessionStorage.getItem('stark-quiz')||'null');if(saved){['niche','ml','pick','publish','care','goal','cycle'].forEach(function(k){if(typeof saved[k]==='string')S[k]=saved[k]});if(!new URLSearchParams(location.search).has('plano')&&typeof saved.plan==='string')S.plan=saved.plan;if(Number.isInteger(saved.i))S.i=Math.max(0,Math.min(6,saved.i));}}catch(e){}
 var qc=new URLSearchParams(location.search).get('ciclo');if(qc==='anual')S.cycle='year';else if(qc==='mensal')S.cycle='month';
 function save(){try{sessionStorage.setItem('stark-quiz',JSON.stringify({i:S.i,niche:S.niche,ml:S.ml,pick:S.pick,publish:S.publish,care:S.care,goal:S.goal,plan:S.plan,cycle:S.cycle}))}catch(e){}}
 var el=$('#c'),elc=el;
 function prog(){$('#pg').style.width=((S.i+1)/STEPS.length*100)+'%';$('.prog').setAttribute('aria-valuenow',S.i+1);$('#progress-count').textContent=(S.i+1)+' de '+STEPS.length;$('#progress-label').textContent=S.i<6?'Seu perfil':S.i===6?'Seu plano de ação':S.i===7?'Sua conta':S.i===8?'Seu plano':'Pagamento';}
 function go(n){S.i=n;save();prog();render();window.scrollTo(0,0)}
 function api(p,b){return fetch(p,b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{}).then(function(r){return r.json().catch(function(){return {}}).then(function(d){if(!r.ok){var e=new Error(d.error||'Erro '+r.status);e.status=r.status;throw e}return d})})}
 var LG={'Mercado Livre':'mercadolivre','Shopee':'shopee','Amazon':'amazon','Shopify ou Nuvemshop':'shopify'};
 function opts(list,cur,key){return '<div class="opts">'+list.map(function(o,i){return '<button type="button" class="opt'+(cur===o[0]?' on':'')+'" style="--i:'+i+'" data-k="'+key+'" data-v="'+esc(o[0])+'"><span class="rd"></span><span>'+esc(o[0])+(o[1]?'<small>'+esc(o[1])+'</small>':'')+'</span>'+(key==='ml'&&LG[o[0]]?'<img class="plg" src="'+(LG[o[0]]==='mercadolivre'?'/mercado-livre-icon.png':'/integracoes-logos/'+LG[o[0]]+'-icon.png')+'" alt="" loading="lazy">':'')+'</button>'}).join('')+'</div>'}
 function nav(canNext,label,back){return '<div class="cta2"><button class="btn" id="nx" type="button"'+(canNext?'':' disabled style="opacity:.5"')+'>'+(label||'Continuar')+'</button>'+(back?'<button class="back" id="bk" type="button">Voltar</button>':'')+'</div><div class="err" id="er" role="alert"></div>'}
 function wire(next,back){var n=$('#nx');if(n)n.onclick=next;var b=$('#bk');if(b)b.onclick=back||function(){go(S.i-1)}}
 function err(m){var e=$('#er');if(e)e.textContent=m||''}
 function render(){var s=STEPS[S.i];document.body.classList.toggle('paystep',s==='pay');document.body.classList.toggle('planstep',s==='plan');if(s!=='pay'){var co=document.getElementById('co');if(co){co.remove();el=elc}}if(Q[s])rQ(s);else ({niche:rNiche,summary:rSummary,account:rAccount,plan:rPlan,pay:rPay})[s]();var h=el.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}


 var NICHES=['Casa e cozinha','Beleza','Pet shop','Fitness','Eletrônicos','Infantil','Automotivo','Moda','Ferramentas'];
 function rNiche(){
  el.innerHTML='<div class="step">Passo 1</div><h1>O que você quer vender?</h1><p class="sub">Escolha uma categoria para direcionar sua pesquisa de produtos e fornecedores.</p><div class="tiles">'+NICHES.map(function(x,i){return '<button type="button" class="tile'+(S.niche===x?' on':'')+'" style="--i:'+i+'" data-v="'+x+'">'+x+'</button>'}).join('')+'<button type="button" class="tile" id="oth" style="--i:9">Outro</button></div><div class="fld" id="ow" style="display:none"><input id="ni" type="text" maxlength="60" placeholder="Digite seu nicho" autocomplete="off"></div><div id="nw"></div>';
  el.querySelectorAll('.tile[data-v]').forEach(function(b){b.onclick=function(){S.niche=b.dataset.v;go(1)}});
  $('#oth').onclick=function(){$('#ow').style.display='block';$('#ni').focus();$('#nw').innerHTML=nav(true,'Continuar',false);wire(function(){var v=$('#ni').value.trim();if(v.length<2)return err('Digite o nicho');S.niche=v;go(1)})}
 }
 var Q={
  ml:{n:2,t:'Onde você quer fazer sua próxima venda?',s:'Escolha seu canal principal, mesmo que ainda esteja começando.',o:[
   ['Mercado Livre','Marketplace','Conecte sua conta pelo painel para usar a integração de produtos e pedidos.'],
   ['Shopee','Marketplace','Vamos registrar seu interesse na Shopee. A conexão automática com esse canal ainda não está disponível nesta versão.'],
   ['Amazon','Marketplace','Vamos registrar seu interesse na Amazon. A conexão automática com esse canal ainda não está disponível nesta versão.'],
   ['Shopify ou Nuvemshop','Minha própria loja','Planeje seu catálogo e fornecedores aqui. A conexão automática com essas lojas ainda não está disponível nesta versão.'],
   ['Ainda vou escolher','Quero estruturar minha loja primeiro','Comece pela categoria e pela seleção de produtos. Consulte as conexões disponíveis no painel antes de contratar.']]},
  pick:{n:3,t:'Como quer encontrar seu próximo produto?',s:'Troque a busca sem direção por uma seleção com critérios.',o:[
   ['A Stark escolhe','Quero uma seleção para analisar','A Stark pesquisa produtos do nicho e classifica fornecedores pela reputação pública.|Compare fornecedores e produtos antes de decidir.|Considere custo, taxas e margem antes de publicar.'],
   ['Eu escolho','Quero ver e decidir cada um','Você navega pelo ranking de produtos e escolhe os que quiser. A Stark mostra vendas, nota do fornecedor e margem.']]},
  publish:{n:4,t:'Menos trabalho para colocar um produto no ar?',s:'Importe fotos e descrição originais. Escolha como quer revisar seus anúncios.',o:[
   ['Publicar na importação','Quero agilizar produtos já conferidos','No canal compatível, ative a publicação ao executar a importação. Esta resposta não publica nada nem ativa uma automação.'],
   ['Eu reviso antes','Aprovo cada anúncio','A Stark deixa tudo pronto como rascunho. Você confere, ajusta o que quiser e publica com 1 toque.']]},
  care:{n:5,t:'Como você quer ganhar tempo no atendimento?',s:'Respostas mais rápidas, com o nível de controle que faz sentido para você.',o:[
   ['Stark responde','Perguntas automáticas, avaliações com revisão','Perguntas podem ser enviadas automaticamente depois que você ativa o recurso. Para avaliações, a Stark prepara sugestões para copiar.'],
   ['Eu respondo','Quero controlar as respostas','A Stark prepara a resposta e você só revisa e envia.']]},
  goal:{n:6,t:'Qual é o próximo passo da sua loja?',s:'Vamos sugerir um ponto de partida. Você compara os planos antes de contratar.',o:[
   ['Renda extra','Começar com um catálogo enxuto','Comece com menos produtos para avaliar procura, custos e margem. Você escolhe o plano adequado ao seu catálogo.'],
   ['Faturar todo mês','Loja como negócio principal','Você acompanha o faturamento em tempo real e vê o que mais vende.'],
   ['Escalar o que já vendo','Ampliar meu catálogo','Compare a capacidade dos planos com a quantidade de produtos que pretende trabalhar. Você escolhe quanto espaço precisa.']]}
 };
 function rQ(k){
  var q=Q[k],cur=S[k];if(!q.o.some(function(o){return o[0]===cur})){cur='';S[k]=''}
  el.innerHTML='<div class="step">Passo '+q.n+'</div><h1>'+q.t+'</h1><p class="sub">'+q.s+'</p>'+opts(q.o.map(function(o){return [o[0],o[1]]}),cur,k)+'<div id="inf"></div>'+nav(!!cur,'Continuar',true);
  if(cur){var o=q.o.filter(function(x){return x[0]===cur})[0];var parts=o[2].split('|');$('#inf').innerHTML='<div class="info"><i>Stark</i><p>'+esc(parts[0])+'</p>'+(parts.length>1?'<ul>'+parts.slice(1).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>':'')+'</div>'}
  bindOpts(function(){
   /* troca a seleção no lugar, sem redesenhar a tela (evita sumir e voltar) */
   var v=S[k];el.querySelectorAll('.opt[data-k]').forEach(function(b){var on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
   var o=q.o.filter(function(x){return x[0]===v})[0],inf=$('#inf');
   if(o&&inf){var parts=o[2].split('|');inf.innerHTML='<div class="info"><i>Stark</i><p>'+esc(parts[0])+'</p>'+(parts.length>1?'<ul>'+parts.slice(1).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>':'')+'</div>'}
   var nx=$('#nx');if(nx){nx.disabled=false;nx.style.opacity=''}
  });
  wire(function(){go(S.i+1)})
 }
 function bindOpts(re){el.querySelectorAll('.opt[data-k]').forEach(function(b){b.setAttribute('aria-pressed',String(b.classList.contains('on')));b.onclick=function(){S[b.dataset.k]=b.dataset.v;save();re()}})}
 function rSummary(){
  S.cycle=S.cycle||'month';var recommended=S.goal==='Escalar o que já vendo'?'escala':S.goal==='Renda extra'?'start':'pro';S.rec=recommended;if(!new URLSearchParams(location.search).has('plano'))S.plan=recommended;
  el.innerHTML='<div class="step">Seu plano de ação</div><h1>Uma operação do seu jeito.</h1><p class="sub">Nicho: '+esc(S.niche)+'. Objetivo: '+esc(S.goal)+'. Recomendação: '+esc(recommended==='start'?'Start':recommended==='pro'?'Pro':'Escala')+' — você pode trocar antes de pagar.</p><div class="flow">'+[
   ['1','Defina seu canal',S.ml==='Mercado Livre'?'Conecte sua conta pelo painel para usar a integração disponível.':'Canal de interesse: '+S.ml+'. Confira as conexões disponíveis no painel antes de contratar.'],
   ['2',S.pick==='Eu escolho'?'Você escolhe os produtos':'Pesquise os produtos do nicho','Importe fotos originais e descrições de '+S.niche+'. '+(S.publish==='Eu reviso antes'?'Revise os rascunhos antes de publicar.':'Ative a publicação ao executar a importação.')],
   ['3',S.care==='Eu respondo'?'Revise suas respostas':'Configure o atendimento',S.care==='Eu respondo'?'Use sugestões e envie as respostas que aprovar.':'Ative respostas automáticas a perguntas no painel. Avaliações recebem sugestões para copiar.'],
   ['4','Você acompanha as vendas','Consulte pedidos do canal conectado. A Stark organiza os dados; você finaliza a compra com o fornecedor.']].map(function(x,i){return '<div class="fs" style="--i:'+i+'"><b>'+x[0]+'</b><div><strong>'+x[1]+'</strong><span>'+esc(x[2])+'</span></div></div>'}).join('')+'</div>'+nav(true,S.logged?'Ver planos':'Criar minha conta',true);
  wire(function(){go(S.i+1)})
 }
 function mask(v,t){v=v.replace(/\D/g,'');if(t==='cpf')return v.slice(0,11).replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');if(t==='tel'){v=v.slice(0,11);return v.length>10?v.replace(/(\d{2})(\d{5})(\d{4})/,'($1) $2-$3'):v.replace(/(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3')}return v}
 function rAccount(){
  if(S.logged){if(S.needQuiz){api('/api/quiz',{niche:S.niche,quiz:{channel:S.ml,ml:S.ml,pick:S.pick,publish:S.publish,care:S.care,goal:S.goal}}).then(function(){S.needQuiz=false;if(S.active)location.href='/painel/';else go(8)}).catch(function(x){el.innerHTML='<h1>Não deu certo</h1><p class="sub">'+esc(x.message)+'</p><div class="cta2"><button class="btn" id="nx" type="button">Tentar de novo</button></div>';$('#nx').onclick=function(){rAccount()}});return}go(8);return}
  var profile=S.googleProfile;
  el.innerHTML='<h1>'+(profile?'Só faltam alguns dados.':'Sua loja começa aqui.')+'</h1><p class="sub">'+(profile?'Sua identidade Google foi confirmada. Complete os dados necessários para a assinatura.':'Crie sua conta para continuar. Você escolhe o plano e confere o valor antes de pagar.')+'</p>'+(profile?'<div class="google-confirmed">Conectado com Google · '+esc(profile.email)+'</div>':'<button class="google-button" id="google" type="button"'+(S.googleEnabled?'':' disabled')+'><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5Z"/><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.9-4.6l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6.1Z"/><path fill="#34A853" d="M24 48c6.5 0 11.900-2.100 15.900-5.800l-7.500-5.800c-2.100 1.400-4.800 2.300-8.400 2.300-6.300 0-11.600-4.100-13.500-9.900l-7.900 6.100C6.5 42.600 14.600 48 24 48Z"/></svg><span>Continuar com Google</span></button>'+(S.googleEnabled?'':'<p class="google-note">Google estará disponível após a ativação. Por enquanto, continue com e-mail.</p>')+'<div class="account-divider"><span>ou use seu e-mail</span></div>')+'<form id="account-form"><div class="fld"><label for="n">Nome completo</label><input id="n" autocomplete="name" required minlength="3" value="'+esc(profile?profile.name:'')+'"></div><div class="fld"><label for="e">E-mail</label><input id="e" type="email" autocomplete="email" inputmode="email" required value="'+esc(profile?profile.email:'')+'"'+(profile?' readonly':'')+'></div><div class="two"><div class="fld"><label for="t">Telefone</label><input id="t" inputmode="tel" autocomplete="tel" required placeholder="(11) 99999-9999"></div><div class="fld"><label for="d">CPF</label><input id="d" inputmode="numeric" required placeholder="000.000.000-00"></div></div>'+(profile?'':'<div class="fld"><label for="p">Senha</label><input id="p" type="password" autocomplete="new-password" required minlength="8" placeholder="Pelo menos 8 caracteres"></div>')+'<p class="account-help">Telefone e CPF são usados no cadastro da assinatura.</p>'+'<div id="bot" style="margin:0 0 10px;grid-column:1/-1"></div><input type="text" name="xq_check" id="hp" tabindex="-1" autocomplete="off" readonly aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">'+nav(true,'Criar conta e ver planos',true)+'</form>';
  if(window.starkBot)starkBot.mount($('#bot'));
  $('#t').oninput=function(){this.value=mask(this.value,'tel')};$('#d').oninput=function(){this.value=mask(this.value,'cpf')};
  var google=$('#google');if(google)google.onclick=function(){save();location.href='/api/auth/google/start'};
  $('#nx').type='submit';$('#bk').onclick=function(){go(6)};
  $('#account-form').onsubmit=function(event){event.preventDefault();var b=$('#nx');if(b.disabled)return;b.disabled=true;err('');b.textContent='Criando sua conta…';api('/api/signup',{hp:($('#hp')||{}).value||'',cf:window.starkBot?starkBot.token():'',google:!!profile,name:$('#n').value,email:$('#e').value,phone:$('#t').value,cpf:$('#d').value,password:profile?'':$('#p').value,niche:S.niche,quiz:{channel:S.ml,ml:S.ml,pick:S.pick,publish:S.publish,care:S.care,goal:S.goal}}).then(function(d){if(window.stkTrack)stkTrack('CompleteRegistration',{content_name:'conta',status:true},null,true);if(d&&d.verify){rVerify(d.email,d.sent);return}S.logged=true;go(8)}).catch(function(x){err(x.message);if(window.starkBot)starkBot.reset();b.disabled=false;b.textContent='Criar conta e ver planos'})};
  var reason=new URLSearchParams(location.search).get('google_error');if(reason){err(({existing:'Este e-mail já tem uma conta. Use “Já tenho conta” e entre com sua senha.',canceled:'Conexão cancelada. Você pode tentar novamente ou usar seu e-mail.',expired:'A conexão expirou. Tente novamente.',unavailable:'O Google ainda não foi ativado. Continue com seu e-mail.'})[reason]||'Não foi possível confirmar o Google. Tente novamente ou use seu e-mail.')}
 }
 function rVerify(email,sent){
  save();
  el.innerHTML='<div class="verify"><div class="verify-ic" aria-hidden="true">✉</div><h1>Confirme seu e-mail.</h1><p class="sub">'+(sent?'Enviamos um link de confirmação para <b>'+esc(email)+'</b>. Abra o e-mail e toque em “Confirmar e-mail” para continuar.':'Sua conta foi criada, mas não conseguimos enviar o e-mail agora. Toque em reenviar para tentar de novo.')+'</p><div class="cta2"><button class="btn" id="ok" type="button">Já confirmei</button><button class="back" id="rs" type="button">Reenviar e-mail</button></div><p class="verify-note" id="vn">Não achou? Olhe também o spam. O link vale por 24 horas.</p></div>';
  var vt=0,busy=false;
  function chk(manual){
   if(busy)return;busy=true;var ok=$('#ok');if(manual&&ok){ok.disabled=true;ok.textContent='Verificando…'}
   fetch('/api/verify-status',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():{verified:false}}).catch(function(){return{verified:false}}).then(function(d){
    busy=false;
    if(!$('#ok')){clearInterval(vt);return}
    if(d&&d.verified){clearInterval(vt);document.removeEventListener('visibilitychange',vis);S.logged=true;S.needQuiz=false;save();go(8);return}
    if(manual){var n=$('#vn');if(n)n.textContent='Ainda não vimos a confirmação. Abra o link no e-mail e toque em “Já confirmei” de novo. Se confirmou em outro aparelho, '+'entre com seu e-mail e senha.';ok.disabled=false;ok.textContent='Já confirmei'}
   });
  }
  function vis(){if(!document.hidden)chk(false)}
  clearInterval(vt);vt=setInterval(function(){if(!document.hidden)chk(false)},4000);document.addEventListener('visibilitychange',vis);
  $('#ok').onclick=function(){chk(true)};
  $('#rs').onclick=function(){var b=this;b.disabled=true;api('/api/resend-verification',{email:email}).then(function(){$('#vn').textContent='Se o e-mail existir e ainda não foi confirmado, enviamos um novo link. Aguarde 1 minuto para pedir outro.'}).catch(function(x){$('#vn').textContent=x.message}).then(function(){setTimeout(function(){b.disabled=false},30000)})};
 }
 function rPlan(){
  var CK='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  el.innerHTML='<div class="step">Último passo</div><h1>Escolha seu plano.</h1><p class="sub">Compare recursos, capacidade e valor. Você confere tudo antes de contratar.</p><div class="cy2" id="cy2"><button type="button" data-c="month" class="'+(S.cycle==='year'?'':'on')+'">Mensal</button><button type="button" data-c="year" class="'+(S.cycle==='year'?'on':'')+'">Anual <em>-50%</em></button></div><div class="plans2">'+S.plans.map(function(p,i){var rec=p.id===S.rec,yr=S.cycle==='year';return '<section class="pc2'+(p.highlight?' hl':'')+(S.plan===p.id?' on':'')+'" style="--i:'+i+'"><div class="pc2-h"><h3>'+esc(p.name)+'</h3>'+(rec?'<span class="pc2-bd">Recomendado</span>':(p.highlight?'<span class="pc2-bd">Em destaque</span>':''))+'</div><p class="pc2-tag">'+esc(p.tagline||'')+'</p><div class="pc2-pr">'+(yr?'<s>'+brl(p.price_cents)+'</s>':'')+'<b>'+brl(yr?Math.round(p.annual_price_cents/12):p.price_cents)+'</b><span>/mês</span></div><p class="pc2-fee">'+(yr?'Cobrado '+brl(p.annual_price_cents)+' por ano. Economize '+brl(p.price_cents*12-p.annual_price_cents)+'.':'Cobrança mensal. Cancele quando quiser.')+'</p><button type="button" class="pc2-b'+(p.highlight?' pri':'')+'" data-id="'+p.id+'">Assinar '+esc(p.name)+'</button><ul>'+(p.details||p.features||[]).map(function(f){return '<li><span>'+CK+'</span>'+esc(f)+'</li>'}).join('')+'</ul></section>'}).join('')+'</div><div class="cta2 plans-back"><button class="back" id="bk" type="button">Voltar</button><button class="back" id="later" type="button">Escolher plano depois</button></div><p class="pc2-fee" style="text-align:center;margin-top:10px">Você pode conhecer o painel agora. Para usar os recursos, é preciso assinar um plano.</p>';
  el.querySelectorAll('.pc2-b').forEach(function(b){b.onclick=function(){if(b.classList.contains('ld'))return;S.plan=b.dataset.id;save();var g=el.querySelector('.plans2');if(g)g.classList.add('go');var c=b.closest('.pc2');if(c)c.classList.add('sel');b.classList.add('ld');b.setAttribute('aria-busy','true');b.innerHTML='<i class="bsp"></i>Abrindo checkout...';setTimeout(function(){go(9)},900)}});
  var cy=el.querySelector('#cy2');if(cy)cy.onclick=function(e){var b=e.target.closest('[data-c]');if(!b)return;S.cycle=b.dataset.c;save();go(8)};
  var bk=$('#bk');if(bk){if(S.logged&&!S.needQuiz)bk.remove();else bk.onclick=function(){go(6)}}var lt=$('#later');if(lt)lt.onclick=function(){location.href='/painel/'}
 }
 function plan(){return S.plans.filter(function(p){return p.id===S.plan})[0]||S.plans[0]}
 var IC_PIX='<img class="pxi" src="/payments/pix.png" alt="" width="18" height="18">';
 var IC_CARD='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6.5 15h4"/></svg>';
 var BRANDS=['visa','mastercard','elo','hipercard'].map(function(b){return '<span class="bd"><img src="/payments/'+b+'.png" alt="'+b+'"></span>'}).join('');
 var IC_LOCK='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

 var CHIPS='<span class="chip" style="background:#1a4fa3"><svg viewBox="0 0 32 20" width="32" height="20"><text x="16" y="14" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-style="italic" font-size="10" fill="#fff">VISA</text></svg></span><span class="chip" style="background:#111"><svg viewBox="0 0 32 20" width="32" height="20"><circle cx="12.5" cy="10" r="6" fill="#eb001b"/><circle cx="19.5" cy="10" r="6" fill="#f79e1b"/><path d="M16 5.2a6 6 0 0 1 0 9.6 6 6 0 0 1 0-9.6z" fill="#ff5f00"/></svg></span><span class="chip" style="background:#fff;border:1px solid #d9d9d9"><img src="/payments/elo.png" alt="Elo" height="14"></span>';
 var QRI='<svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="#6b6b6b" stroke-width="2.4" stroke-linecap="round"><path d="M3 12V3h9M28 3h9v9M37 28v9h-9M12 37H3v-9"/><rect x="12" y="12" width="6" height="6" fill="#6b6b6b" stroke="none"/><rect x="22" y="12" width="6" height="6" fill="#6b6b6b" stroke="none"/><rect x="12" y="22" width="6" height="6" fill="#6b6b6b" stroke="none"/><rect x="22" y="22" width="6" height="6" fill="#6b6b6b" stroke="none"/></svg>';
 var ICI='<svg viewBox="0 0 24 24" width="20" height="20" fill="#6b6b6b"><rect x="2" y="5" width="20" height="14" rx="2.5"/><rect x="2" y="9" width="20" height="3" fill="#fff"/></svg>';
 function coShell(p){
  var o=document.getElementById('co');if(o)o.remove();
  o=document.createElement('div');o.id='co';o.className='co2';
  var yr=S.cycle==='year',P=brl(yr?p.annual_price_cents:p.price_cents);
  o.innerHTML='<aside class="co2-l"><div class="co2-in"><div class="co2-top"><button type="button" class="co2-back" id="cbk" aria-label="Voltar para os planos"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button><span class="co2-lg0"><img src="/favicon.png" alt="" width="28" height="28"></span><b>Stark</b><button type="button" class="co2-dt" id="cdt2">Detalhes<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div><div class="co2-sum"><small>Assinar Stark '+esc(p.name)+'</small><strong>'+P+'</strong><span>'+(yr?'por ano, renovado todo ano':'por mês, renovado todo mês')+'</span></div><button type="button" class="co2-tg" id="ctg" aria-expanded="false"><span>Exibir detalhes</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div class="co2-cur" role="group" aria-label="Moeda"><button type="button" class="on" data-cur="BRL" aria-pressed="true"><svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#229e45"/><path d="M10 1.8L18 7l-8 5.2L2 7z" fill="#f8e509"/><circle cx="10" cy="7" r="3" fill="#2b3fb6"/></svg><span>BRL</span></button><button type="button" data-cur="USD" aria-pressed="false"><svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#fff"/><g fill="#d22f27"><rect y="0" width="20" height="1.6"/><rect y="3.2" width="20" height="1.6"/><rect y="6.4" width="20" height="1.6"/><rect y="9.6" width="20" height="1.6"/><rect y="12.4" width="20" height="1.6"/></g><rect width="9" height="7.8" fill="#3c3b6e"/></svg><span>USD</span></button></div><p class="co2-cn">As cobranças são feitas em reais (BRL) e podem variar de acordo com as taxas de câmbio.</p><div class="co2-det" id="cdt"><div class="co2-it"><div><b>Stark '+esc(p.name)+'</b><small>'+(yr?'Cobrado anualmente (50% de desconto)':'Cobrado mensalmente')+'</small></div><div class="co2-ir"><b>'+P+'</b><small>'+P+(yr?' por ano':' por assinatura')+'</small></div></div><div class="co2-ln sub"><span>Subtotal</span><b>'+P+'</b></div><div class="co2-ln mut"><span>Imposto <i class="co2-i" tabindex="0" role="note" aria-label="O imposto é calculado de acordo com as informações de faturamento e os detalhes do produto." data-tip="O imposto é calculado de acordo com as informações de faturamento e os detalhes do produto.">i</i></span><span>R$ 0,00</span></div><div class="co2-ln tot"><span>Total devido hoje</span><b>'+P+'</b></div></div></div></aside><main class="co2-r"><div id="cor"></div></main>';
  document.body.appendChild(o);elc.innerHTML='';el=$('#cor');
  $('#cbk').onclick=function(){if(S.logged&&!S.needQuiz&&new URLSearchParams(location.search).has('pagar'))location.href='/painel/#planos';else go(8)};
  var tg=function(){var d=$('#cdt'),on=!d.classList.contains('open');d.classList.toggle('open',on);$('#ctg').setAttribute('aria-expanded',on);$('#ctg span').textContent=on?'Ocultar detalhes':'Exibir detalhes';$('#cdt2').firstChild.nodeValue=on?'Fechar':'Detalhes'};
  $('#ctg').onclick=tg;$('#cdt2').onclick=tg;
 }
 function legal(p){
  return '<p class="co2-lg">'+(S.method==='card'?'Ao assinar, você autoriza a Stark a cobrar '+brl(S.cycle==='year'?p.annual_price_cents:p.price_cents)+(S.cycle==='year'?' por ano':' por mês')+' neste cartão, de acordo com os termos, até que você cancele.':'Ao assinar, você contrata o plano Stark '+esc(p.name)+' por '+brl(S.cycle==='year'?p.annual_price_cents:p.price_cents)+(S.cycle==='year'?' por ano, renovado todo ano':' por mês, renovado todo mês')+', de acordo com os termos, até que você cancele.')+'</p><p class="co2-lg">Ao fazer seu pedido, você concorda com os nossos <a href="/termos/" target="_blank" rel="noopener">Termos de Serviço</a> e com a nossa <a href="/privacidade/" target="_blank" rel="noopener">Política de Privacidade</a>.</p><div class="co2-pw">Powered by <img src="/payments/stripe-logo.png" alt="Stripe" height="16"><i></i><a href="/termos/" target="_blank" rel="noopener">Jurídico</a></div>'
 }
 function rPay(){
  var p=plan();
  if(!document.getElementById('co')||el.id!=='cor')coShell(p);
  var pm=function(m,ic,label,extra){var on=S.method===m;return '<div class="pm'+(on?' on':'')+'"><button class="pmh tab" data-m="'+m+'" type="button" role="radio" aria-checked="'+on+'"><span class="rd"></span>'+ic+'<span class="pml"><b>'+label+'</b></span>'+(extra||'')+'</button>'+(on?'<div class="pmb" id="pf"></div>':'')+'</div>'};
  var addr=addrHtml();
  el.innerHTML='<div class="co2-h">Dados de contato</div><div class="co2-f"><label class="co2-l2" for="ce">E-mail</label><input id="ce" class="solo" type="email" value="'+esc(S.email||'')+'" readonly autocomplete="email"></div><div class="co2-h">Forma de pagamento</div><div class="pms" role="radiogroup" aria-label="Forma de pagamento">'+pm('pix',IC_PIX,'Pix','')+pm('card',ICI,'Cartão','<span class="brands hb">'+CHIPS+'</span>')+'</div><div class="co2-h bill">Dados de faturamento</div><div class="bbox"><input id="co" autocomplete="cc-name" placeholder="Nome completo" value="'+esc(S.name||'')+'"><select id="cpa" aria-label="País" disabled><option>Brasil</option></select>'+addr+'</div><div class="aerr" id="aer" role="alert"></div><div class="cta2"><button class="btn" id="nx" type="button">Assinar</button></div><div class="err" id="er" role="alert"></div>'+legal(p);var ce0=document.getElementById('ce');if(ce0&&!ce0.value){fetch('/api/session',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(m){var e=m&&m.account&&m.account.email;if(e){S.email=e;var c=document.getElementById('ce');if(c)c.value=e}}).catch(function(){})}ev('InitiateCheckout');
  el.querySelectorAll('.tab').forEach(function(b){b.onclick=function(){if(S.method!==b.dataset.m){S.method=b.dataset.m;rPay()}}});
  wireAddr();
  if(S.method==='pix'){
   $('#pf').innerHTML='<label class="co2-l2" for="cd">CPF ou CNPJ</label><input id="cd" class="solo" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" value="'+esc(fmtDoc(S.doc||''))+'"><div class="pxn"><span>'+QRI+'</span><p>Um código QR será exibido para você escanear e concluir sua compra.</p></div><p class="pxs">Pague pelo app do seu banco. O acesso é liberado assim que o pagamento é confirmado.</p><p class="pxb">Ao confirmar seu pagamento com Pix, você paga o primeiro mês da assinatura. Nos meses seguintes enviamos o link de renovação por e-mail.</p>';
   $('#cd').oninput=function(){this.value=fmtDoc(this.value);S.doc=this.value};
   $('#nx').onclick=function(){var d=($('#cd').value||'').replace(/\D/g,'');if(d.length!==11&&d.length!==14)return err('Informe um CPF ou CNPJ válido');pay({method:'pix',document:d},$('#nx'))}
  }else{
   $('#pf').innerHTML='<div class="cbox"><div class="cnum"><input id="cn" inputmode="numeric" autocomplete="cc-number" placeholder="1234 1234 1234 1234"></div><div class="crow"><input id="cv" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" aria-label="Validade" maxlength="5"><input id="cc" inputmode="numeric" autocomplete="cc-csc" maxlength="4" placeholder="CVV" aria-label="Código de segurança"></div></div>';
   $('#cn').oninput=function(){this.value=this.value.replace(/\D/g,'').slice(0,19).replace(/(.{4})/g,'$1 ').trim()};
   $('#cv').oninput=function(){var v=this.value.replace(/\D/g,'').slice(0,4);this.value=v.length>2?v.slice(0,2)+'/'+v.slice(2):v};
   $('#nx').onclick=function(){
    var ex=$('#cv').value.split('/');if(ex.length!==2||ex[1].length!==2)return err('Confira a validade do cartão');
    var ad=addrCheck();if(!ad)return;
    pay({method:'card',card:{number:$('#cn').value,owner:$('#co').value,expiresAt:'20'+ex[1]+'-'+ex[0],cvv:$('#cc').value},address:ad},$('#nx'))
   }
  }
 }

 var UFS=[['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins']];
 S.a=S.a||{line:'',line2:'',city:'',uf:'',cep:'',bairro:'',open:false};
 function addrHtml(){
  var A=S.a,card=S.method==='card';
  return '<div class="adw"><input id="cr" autocomplete="off" placeholder="'+(card?'Endereço':'Endereço (opcional)')+'" value="'+esc(A.line)+'" aria-autocomplete="list"></div><div class="adx" id="adx"'+(A.open?'':' hidden')+'><div class="l2"><input id="c2" autocomplete="address-line2" placeholder="Linha 2 do endereço" value="'+esc(A.line2)+'"><em>Opcional</em></div>'+(card?'<input id="cb" autocomplete="address-level3" placeholder="Bairro" value="'+esc(A.bairro)+'">':'')+'<input id="ci" autocomplete="address-level2" placeholder="Cidade" value="'+esc(A.city)+'"><select id="cu" aria-label="Estado"><option value="">Estado</option>'+UFS.map(function(u){return '<option value="'+u[0]+'"'+(A.uf===u[0]?' selected':'')+'>'+u[1]+'</option>'}).join('')+'</select><input id="cz" inputmode="numeric" autocomplete="postal-code" placeholder="Código postal" value="'+esc(A.cep)+'"></div>'
 }
 function sugBox(){var b=document.getElementById('sug');if(!b){b=document.createElement('div');b.id='sug';b.className='sug';b.hidden=true;document.body.appendChild(b)}return b}
 function sugClose(){var b=document.getElementById('sug');if(b)b.hidden=true}
 function sugPlace(){var i=$('#cr'),b=sugBox();if(!i)return;var r=i.getBoundingClientRect();b.style.left=r.left+'px';b.style.width=r.width+'px';b.style.top=(r.bottom+4)+'px'}
 function openAdx(){S.a.open=true;var x=$('#adx');if(x)x.hidden=false}
 function wireAddr(){
  var A=S.a,inp=$('#cr'),tm,seq=0;
  var sync=function(){A.line=inp.value;A.line2=$('#c2').value;A.city=$('#ci').value;A.uf=$('#cu').value;A.cep=$('#cz').value;var b=$('#cb');if(b)A.bairro=b.value;$('#aer').textContent='';el.querySelectorAll('.adx .bad,.adw .bad').forEach(function(n){n.classList.remove('bad')})};
  ['c2','ci','cu','cz','cb'].forEach(function(id){var n=$('#'+id);if(n)n.oninput=n.onchange=sync});
  $('#cz').oninput=function(){var v=this.value.replace(/\D/g,'').slice(0,8);this.value=v.length>5?v.slice(0,5)+'-'+v.slice(5):v;sync();if(v.length===8&&!A.city)api('/api/address/cep?cep='+v).then(function(d){var it=d&&d.item;if(!it)return;if(!A.city){$('#ci').value=it.city||''}if(!$('#cu').value){$('#cu').value=it.uf||''}var b=$('#cb');if(b&&!b.value)b.value=it.district||'';if(!inp.value&&it.street)inp.value=it.street+' ';sync()}).catch(function(){})};
  var show=function(items){
   var b=sugBox();sugPlace();
   b.innerHTML='<div class="sg-h"><span>Sugestões de endereço</span><button type="button" class="sg-x" aria-label="Fechar">×</button></div>'+items.map(function(it,i){return '<button type="button" class="sg-i" data-i="'+i+'"><b>'+esc(it.main)+'</b> '+esc(it.sub)+'</button>'}).join('')+'<button type="button" class="sg-m">Inserir endereço manualmente</button>';
   b.hidden=false;
   b.querySelector('.sg-x').onmousedown=function(e){e.preventDefault();sugClose()};
   b.querySelector('.sg-m').onmousedown=function(e){e.preventDefault();sugClose();openAdx();var c=$('#ci');if(c&&!c.value)c.focus()};
   b.querySelectorAll('.sg-i').forEach(function(n){n.onmousedown=function(e){e.preventDefault();var it=items[+n.dataset.i];inp.value=it.main.replace(/,\s*/,' ');A.line=inp.value;if(it.city)$('#ci').value=it.city;if(it.uf)$('#cu').value=it.uf;if(it.cep){var c=it.cep;$('#cz').value=c.length===8?c.slice(0,5)+'-'+c.slice(5):c}var bb=$('#cb');if(bb&&it.district)bb.value=it.district;sync();openAdx();sugClose()}});
  };
  inp.oninput=function(){sync();clearTimeout(tm);var q=inp.value.trim();if(q.length<4){sugClose();return}var my=++seq;tm=setTimeout(function(){api('/api/address/search?q='+encodeURIComponent(q)).then(function(d){if(my!==seq)return;show((d&&d.items)||[])}).catch(function(){if(my===seq)show([])})},300)};
  inp.onblur=function(){setTimeout(sugClose,150)};
  inp.onfocus=function(){if(inp.value.trim().length>=4&&!A.open)inp.oninput()};
  window.addEventListener('resize',sugClose);var sc=document.getElementById('co');if(sc)sc.onscroll=sugClose;
 }
 function addrCheck(){
  var A=S.a;openAdx();
  var line=$('#cr').value.trim(),m=line.match(/^(.*?)[,\s]+(\d+[A-Za-z]?)$/),street=m?m[1].trim():line,number=m?m[2]:'';
  var cep=($('#cz').value||'').replace(/\D/g,''),bairro=$('#cb')?$('#cb').value.trim():'',city=$('#ci').value.trim(),uf=$('#cu').value;
  var checks=[[!street,'cr','Insira seu endereço.'],[street&&!number,'cr','Insira o número do endereço.'],[!bairro,'cb','Insira seu bairro.'],[!city,'ci','Insira sua cidade.'],[!uf,'cu','Selecione seu estado.'],[cep.length!==8,'cz','Insira seu código postal.']];
  var first=null;checks.forEach(function(c){if(c[0]){var n=$('#'+c[1]);if(n)n.classList.add('bad');if(!first)first=c}});
  if(first){$('#aer').textContent=first[2];var n=$('#'+first[1]);if(n)n.focus();return null}
  return {zipCode:cep,street:street,number:number,neighborhood:bairro,city:city,state:uf}
 }
 function fmtDoc(v){v=String(v).replace(/\D/g,'').slice(0,14);if(v.length<=11)return v.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');return v.replace(/(\d{2})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1/$2').replace(/(\d{4})(\d{1,2})$/,'$1-$2')}
 function val(){var p=(S.plans||[]).filter(function(x){return x.id===S.plan})[0];if(!p)return 0;return (S.cycle==='year'?(p.annual_price_cents||p.price_cents*6):p.price_cents)/100}
 function ev(n,id){if(window.stkTrack)stkTrack(n,{value:val(),currency:'BRL',content_ids:[S.plan],content_type:'product',content_name:S.plan+(S.cycle==='year'?' anual':' mensal')},id)}
 function pay(body,btn){
  ev('AddPaymentInfo');var fb=window.stkFb?stkFb():{};body.fbp=fb.fbp;body.fbc=fb.fbc;
  btn.disabled=true;err('');var old=btn.innerHTML;btn.innerHTML='<i class="bsp"></i>'+btn.textContent;body.plan=S.plan;body.cycle=S.cycle==='year'?'year':'month';
  api('/api/subscribe',body).then(function(d){
   if(d.status==='active')return done(d.eid);
   if(d.pix){S.pixOld=old;return showPix(d.pix)}
   waiting('Confirmando seu pagamento...');
  }).catch(function(x){btn.disabled=false;btn.innerHTML=old;if(body.method==='card'&&x&&x.status===402)return refused(x.message,true);err(x.message)})
 }

 var CLIP='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M9 2h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1zm1 2v2h4V4h-4z"/></svg>';
 function pixClose(){var m=document.getElementById('pixm');if(m)m.remove();document.removeEventListener('keydown',pixEsc);var b=document.querySelector('#co #nx');if(b&&b.disabled&&S.pixOld!=null){b.disabled=false;b.innerHTML=S.pixOld;S.pixOld=null}}
 function pixEsc(e){if(e.key==='Escape')pixClose()}
 function expText(px){var t=Date.parse(px.expires_at);if(!t)return 'O código QR expira em breve.';var min=Math.max(1,Math.round((t-Date.now())/60000));if(min>=90)return 'O código QR expira em '+Math.round(min/60)+' horas.';if(min>=60)return 'O código QR expira em 1 hora.';return 'O código QR expira em '+min+' minutos.'}
 function showPix(px){
  var qr='';try{var q=qrcode(0,'M');q.addData(px.code);q.make();qr=q.createSvgTag({cellSize:4,margin:0,scalable:true}).replace('<svg','<svg class="qr"')}catch(e){}
  var om=document.getElementById('pixm');if(om)om.remove();
  var m=document.createElement('div');m.id='pixm';m.className='pixm';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Pagamento por Pix');
  m.innerHTML='<div class="pixm-b"><button type="button" class="pixm-x" id="pxx" aria-label="Fechar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="pixm-c"><div class="pixm-qr"><div class="pixm-q">'+qr+'<i class="pixm-s"></i></div><img src="/payments/pix.png" alt="" width="20" height="20"></div><p class="pixm-t">'+expText(px)+'</p><div class="pixm-or"><span>OU</span></div><div class="pixm-code" id="pc" title="'+esc(px.code)+'">'+esc(px.code)+'</div><button type="button" class="pixm-cp" id="cp">'+CLIP+'<span>Copiar o código</span></button></div><div class="pixm-toast" id="pxt" hidden>'+CLIP+'<span>Copiado para a área de transferência.</span></div></div>';
  document.body.appendChild(m);document.addEventListener('keydown',pixEsc);
  m.onmousedown=function(e){if(e.target===m)pixClose()};
  $('#pxx').onclick=pixClose;
  $('#cp').onclick=function(){var t=$('#pxt'),ok=function(){t.hidden=false;clearTimeout(t._h);t._h=setTimeout(function(){t.hidden=true},2200)};navigator.clipboard.writeText(px.code).then(ok).catch(function(){var r=document.createRange();r.selectNodeContents($('#pc'));var s=getSelection();s.removeAllRanges();s.addRange(r);ok()})};
  poll()
 }
 function waiting(t){el.innerHTML='<div class="pixbox"><h1>'+esc(t)+'</h1><div class="wait"><i></i>Isso leva alguns segundos</div></div>';poll()}
 var tick;var timer;function poll(){clearInterval(timer);var n=0;timer=setInterval(function(){n++;api('/api/subscription/status').then(function(d){if(d.active){clearInterval(timer);done(d.eid)}else if(d.status==='past_due'||d.status==='canceled'){clearInterval(timer)}}).catch(function(){});if(n>400)clearInterval(timer)},4000)}
 function overlay(kind,inner){var o=document.getElementById('payov');if(o)o.remove();o=document.createElement('div');o.id='payov';o.className='payov '+kind;o.setAttribute('role',kind==='ok'?'status':'alert');o.setAttribute('aria-live','polite');o.innerHTML=inner;document.body.appendChild(o);return o}
 var CHK='<svg class="pv-ic" width="38" height="38" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path class="pv-p" d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 var XIC='<svg class="pv-ic" width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path class="pv-p" d="M6 6l12 12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path class="pv-p pv-p2" d="M18 6L6 18" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
 function done(eid){
  clearInterval(timer);clearInterval(tick);pixClose();if(document.getElementById('payov'))return;
  var pk='stk_pur_'+(eid||'');try{if(localStorage.getItem(pk))eid=null;else localStorage.setItem(pk,'1')}catch(x){}if(eid)ev('Purchase',eid);
  var lines=['Pagamento aprovado!','Ativando sua assinatura...','Abrindo seu painel...'],i=0;
  var o=overlay('ok','<div class="pv-ring"><i></i><i class="spin"></i>'+CHK+'</div><p class="pv-t" id="pvt">'+lines[0]+'</p><p class="pv-s">Não feche esta página.</p>');
  var t=setInterval(function(){i++;if(i>=lines.length){clearInterval(t);return}var e=document.getElementById('pvt');if(!e)return clearInterval(t);e.classList.remove('in');void e.offsetWidth;e.textContent=lines[i];e.classList.add('in')},1100);
  setTimeout(function(){location.href='/painel/'},3600)
 }
 function refused(msg,fromCard){
  clearInterval(timer);clearInterval(tick);
  var o=overlay('bad','<div class="pv-ring"><i></i>'+XIC+'</div><p class="pv-t in">Pagamento recusado</p><p class="pv-s">'+esc(msg||'Não foi possível concluir o pagamento.')+'</p><div class="pv-btns"><button type="button" class="pv-b" id="pv1">'+(fromCard?'Tentar com outro cartão':'Tentar novamente')+'</button>'+(fromCard?'<button type="button" class="pv-b ghost" id="pv2">Pagar com Pix</button>':'')+'</div>');
  $('#pv1').onclick=function(){o.remove();S.method='card';rPay()};
  var p2=$('#pv2');if(p2)p2.onclick=function(){o.remove();S.method='pix';rPay()}
 }

 Promise.all([fetch('/api/plans').then(function(r){return r.json()}),fetch('/api/session').then(function(r){return r.ok?r.json():null}).catch(function(){return null}),fetch('/api/auth/google/status').then(function(r){return r.ok?r.json():null}).catch(function(){return null})]).then(function(r){
  S.plans=r[0].plans;if(!Array.isArray(S.plans)||!S.plans.length)throw new Error('Planos indisponíveis');if(!S.plans.some(function(p){return p.id===S.plan}))S.plan='pro';var me=r[1];
  if(me&&me.account){S.logged=true;S.email=me.account.email||'';S.name=me.account.name||'';S.doc=me.account.document||'';var ja=document.getElementById('ja');if(ja){ja.textContent='Sair';ja.href='#';ja.onclick=function(e){e.preventDefault();fetch('/api/logout',{method:'POST',credentials:'same-origin'}).finally(function(){try{sessionStorage.removeItem('stark-quiz')}catch(x){}location.href='/'})}}S.active=!!(me.subscription&&me.subscription.active);if(!me.account.niche||!me.account.quiz_done){S.needQuiz=true;go(S.niche&&S.goal?7:0);return}if(S.active){location.href='/painel/';return}S.niche=me.account.niche;go(new URLSearchParams(location.search).has('pagar')?9:8);return}
  S.googleEnabled=!!(r[2]&&r[2].enabled);S.googleProfile=r[2]&&r[2].profile;
  if(S.googleProfile&&!(S.niche&&S.goal)){go(0);return}
  if(S.googleProfile||new URLSearchParams(location.search).has('google_error')){go(7);return}
  go(S.i)
 }).catch(function(){el.innerHTML='<h1>Sem conexão</h1><p class="sub">Recarregue a página para continuar.</p>'});
})();
