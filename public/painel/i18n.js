/* Idiomas do painel (PT, EN, ES). O texto-base é o português; EN e ES são aplicados no navegador,
   em textos, placeholders, títulos e aria-label, inclusive nos que o painel desenha depois. */
(function () {
  var D = {
    'Início': ['Home', 'Inicio'], 'Produtos em alta': ['Trending products', 'Productos en alza'], 'Meus produtos': ['My products', 'Mis productos'],
    'Preços e estoque': ['Prices and stock', 'Precios y stock'], 'Rastreamento': ['Tracking', 'Seguimiento'], 'Atendimento': ['Support', 'Atención'],
    'Avaliações': ['Reviews', 'Reseñas'], 'Meus fornecedores': ['My suppliers', 'Mis proveedores'], 'Integrações': ['Integrations', 'Integraciones'],
    'Indique e ganhe': ['Refer and earn', 'Recomienda y gana'], 'Planos': ['Plans', 'Planes'], 'Minha conta': ['My account', 'Mi cuenta'],
    'Configurações': ['Settings', 'Configuración'], 'Ferramentas': ['Tools', 'Herramientas'], 'Conta': ['Account', 'Cuenta'], 'Apps': ['Apps', 'Apps'],
    'Aplicativos': ['Apps', 'Aplicaciones'], 'Mais': ['More', 'Más'], 'Mais áreas': ['More areas', 'Más áreas'], 'Áreas': ['Areas', 'Áreas'], 'Menu': ['Menu', 'Menú'],
    'Resumo do faturamento': ['Revenue summary', 'Resumen de facturación'], 'Tutorial': ['Tutorial', 'Tutorial'], 'Hoje': ['Today', 'Hoy'],
    'Volume bruto': ['Gross volume', 'Volumen bruto'], 'Pedidos pagos': ['Paid orders', 'Pedidos pagados'], 'Ticket médio': ['Average ticket', 'Ticket medio'],
    'Lucro bruto estimado': ['Estimated gross profit', 'Beneficio bruto estimado'], 'Volume de vendas': ['Sales volume', 'Volumen de ventas'],
    'Período': ['Period', 'Período'], 'Anterior': ['Previous', 'Anterior'], 'Sua operação': ['Your operation', 'Tu operación'], 'Vendas pagas': ['Paid sales', 'Ventas pagadas'],
    'Ver pedidos →': ['View orders →', 'Ver pedidos →'], 'Comece a vender': ['Start selling', 'Empieza a vender'],
    'Buscar produtos em alta →': ['Find trending products →', 'Buscar productos en alza →'], 'Gerenciar produtos →': ['Manage products →', 'Gestionar productos →'],
    'Conectar aplicativos →': ['Connect apps →', 'Conectar aplicaciones →'], 'Andamento dos pedidos': ['Order progress', 'Progreso de los pedidos'],
    'Para acompanhar': ['To follow up', 'Para seguir'], 'Últimas vendas': ['Latest sales', 'Últimas ventas'], 'Últimos 30 dias': ['Last 30 days', 'Últimos 30 días'],
    'últimos 30 dias': ['last 30 days', 'últimos 30 días'], '30 dias': ['30 days', '30 días'], '7 dias': ['7 days', '7 días'],
    'Pago': ['Paid', 'Pagado'], 'Encaminhado ao fornecedor': ['Sent to supplier', 'Enviado al proveedor'], 'A caminho': ['On the way', 'En camino'], 'Entregue': ['Delivered', 'Entregado'],
    'Entregues': ['Delivered', 'Entregados'], 'Em andamento': ['In progress', 'En curso'], 'Todas': ['All', 'Todas'], 'Todos': ['All', 'Todos'],
    'Pedidos para encaminhar': ['Orders to forward', 'Pedidos por enviar'], 'Perguntas sem resposta': ['Unanswered questions', 'Preguntas sin respuesta'],
    'Produtos importados': ['Imported products', 'Productos importados'], 'Produtos publicados': ['Published products', 'Productos publicados'],
    'Adicionar produtos': ['Add products', 'Agregar productos'], 'Seus anúncios prontos para publicar no Mercado Livre.': ['Your listings ready to publish on Mercado Livre.', 'Tus anuncios listos para publicar en Mercado Libre.'],
    'Buscar nos seus produtos': ['Search your products', 'Buscar en tus productos'], 'Ordenar': ['Sort', 'Ordenar'], 'Mais recentes': ['Most recent', 'Más recientes'],
    'Maior margem': ['Highest margin', 'Mayor margen'], 'Menor preço': ['Lowest price', 'Menor precio'], 'Maior preço': ['Highest price', 'Mayor precio'],
    'Publicados': ['Published', 'Publicados'], 'Importados': ['Imported', 'Importados'], 'Publicar': ['Publish', 'Publicar'], 'Ver anúncio': ['View listing', 'Ver anuncio'],
    'preço de venda': ['sale price', 'precio de venta'], 'Editar': ['Edit', 'Editar'], 'Cancelar': ['Cancel', 'Cancelar'], 'Salvar': ['Save', 'Guardar'],
    'Salvar alterações': ['Save changes', 'Guardar cambios'], 'Alterações salvas': ['Changes saved', 'Cambios guardados'], 'Fechar': ['Close', 'Cerrar'], 'Voltar': ['Back', 'Volver'],
    'Carregando...': ['Loading...', 'Cargando...'], 'Carregando…': ['Loading…', 'Cargando…'], 'Atualizar': ['Refresh', 'Actualizar'], 'Copiar': ['Copy', 'Copiar'],
    'Copiar link': ['Copy link', 'Copiar enlace'], 'Link copiado': ['Link copied', 'Enlace copiado'], 'Código copiado': ['Code copied', 'Código copiado'],
    'Remover': ['Remove', 'Quitar'], 'Adicionar': ['Add', 'Agregar'], 'Enviar': ['Send', 'Enviar'], 'Criar': ['Create', 'Crear'], 'Abrir': ['Open', 'Abrir'], 'Conectar': ['Connect', 'Conectar'],
    'Desconectar': ['Disconnect', 'Desconectar'], 'Conectado': ['Connected', 'Conectado'], 'Não conectado': ['Not connected', 'No conectado'], 'Em breve': ['Coming soon', 'Próximamente'],
    'Pesquisar': ['Search', 'Buscar'], 'Filtros': ['Filters', 'Filtros'], 'Limpar filtros': ['Clear filters', 'Limpiar filtros'], 'Mostrar mais': ['Show more', 'Mostrar más'],
    'Produtos em alta · ': ['Trending products · ', 'Productos en alza · '],
    'Pesquise um nicho, filtre e monte o produto com um clique.': ['Search a niche, filter and build the product in one click.', 'Busca un nicho, filtra y arma el producto con un clic.'],
    'Fornecedores verificados': ['Verified suppliers', 'Proveedores verificados'], 'Mais vendidos': ['Best sellers', 'Más vendidos'],
    'Potencial muito alto': ['Very high potential', 'Potencial muy alto'], 'Potencial alto': ['High potential', 'Potencial alto'], 'Potencial médio': ['Medium potential', 'Potencial medio'], 'Potencial baixo': ['Low potential', 'Potencial bajo'],
    'Montar produto': ['Build product', 'Armar producto'], 'Monte o produto': ['Build the product', 'Arma el producto'], 'Margem': ['Margin', 'Margen'], 'Margem de lucro': ['Profit margin', 'Margen de beneficio'],
    'Preço': ['Price', 'Precio'], 'Seu preço': ['Your price', 'Tu precio'], 'Custo atual': ['Current cost', 'Costo actual'], 'Variação do custo': ['Cost change', 'Variación del costo'],
    'Estoque informado': ['Reported stock', 'Stock informado'], 'Consultar agora': ['Check now', 'Consultar ahora'], 'Estoque automático': ['Automatic stock', 'Stock automático'],
    'Monitor de preços e estoque': ['Price and stock monitor', 'Monitor de precios y stock'], 'Monitor de preços': ['Price monitor', 'Monitor de precios'],
    'Suas vendas do Mercado Livre com envio e código de rastreio, como no Mercado Livre.': ['Your Mercado Livre sales with shipping and tracking code, just like in Mercado Livre.', 'Tus ventas de Mercado Libre con envío y código de seguimiento, como en Mercado Libre.'],
    'Buscar por venda, produto ou rastreio': ['Search by sale, product or tracking', 'Buscar por venta, producto o seguimiento'], 'Lucro líquido': ['Net profit', 'Beneficio neto'],
    'A receber': ['To receive', 'Por cobrar'], 'Para comprar': ['To buy', 'Por comprar'], 'após a entrega': ['after delivery', 'tras la entrega'], 'Antecipação': ['Advance', 'Anticipo'],
    'Pagamento aprovado': ['Payment approved', 'Pago aprobado'], 'Preparando envio': ['Preparing shipment', 'Preparando envío'], 'Pronto para enviar': ['Ready to ship', 'Listo para enviar'],
    'Não entregue': ['Not delivered', 'No entregado'], 'Ver detalhes': ['View details', 'Ver detalles'], 'Comprar do fornecedor mais próximo': ['Buy from the nearest supplier', 'Comprar del proveedor más cercano'],
    'Venda': ['Sale', 'Venta'], 'Custo do fornecedor': ['Supplier cost', 'Costo del proveedor'], 'Taxa Mercado Livre': ['Mercado Livre fee', 'Tarifa Mercado Libre'], 'Código de rastreio': ['Tracking code', 'Código de seguimiento'],
    'Marcar como entregue': ['Mark as delivered', 'Marcar como entregado'], 'Marcar como encaminhado': ['Mark as forwarded', 'Marcar como enviado'], 'Copiar endereço de entrega': ['Copy delivery address', 'Copiar dirección de entrega'],
    'Perguntas dos compradores nos seus anúncios, com resposta pronta da Stark.': ['Buyer questions on your listings, with a ready answer from Stark.', 'Preguntas de compradores en tus anuncios, con respuesta lista de Stark.'],
    'Resposta automática': ['Automatic reply', 'Respuesta automática'], 'Gerar outra': ['Generate another', 'Generar otra'], 'Enviar resposta': ['Send reply', 'Enviar respuesta'],
    'Resposta sugerida pela Stark': ['Reply suggested by Stark', 'Respuesta sugerida por Stark'], 'Resposta enviada': ['Reply sent', 'Respuesta enviada'],
    'Comentários dos compradores nos seus produtos publicados no Mercado Livre.': ['Buyer comments on your products published on Mercado Livre.', 'Comentarios de compradores en tus productos publicados en Mercado Libre.'],
    'Guarde quem vende para você e encontre novos fornecedores.': ['Save who sells for you and find new suppliers.', 'Guarda a quien vende para ti y encuentra nuevos proveedores.'],
    'Minha lista': ['My list', 'Mi lista'], 'Descobrir': ['Discover', 'Descubrir'], 'Adicionar fornecedor': ['Add supplier', 'Agregar proveedor'], 'Salvar fornecedor': ['Save supplier', 'Guardar proveedor'],
    'Todas as categorias': ['All categories', 'Todas las categorías'], 'Buscar na sua lista': ['Search your list', 'Buscar en tu lista'], 'Sua lista está vazia': ['Your list is empty', 'Tu lista está vacía'],
    'Fornecedor': ['Supplier', 'Proveedor'], 'Categoria': ['Category', 'Categoría'], 'Nome': ['Name', 'Nombre'], 'Observações': ['Notes', 'Notas'], 'Site': ['Website', 'Sitio web'],
    'Conecte a Stark aos canais onde você vende. Produtos, pedidos e entregas em um lugar só.': ['Connect Stark to the channels where you sell. Products, orders and deliveries in one place.', 'Conecta Stark a los canales donde vendes. Productos, pedidos y entregas en un solo lugar.'],
    'Instalado': ['Installed', 'Instalado'], 'Todos os apps': ['All apps', 'Todas las apps'], 'Buscar aplicativos': ['Search apps', 'Buscar aplicaciones'], 'Em destaque': ['Featured', 'Destacados'],
    'Em liberação': ['Rolling out', 'En lanzamiento'], 'Gerenciar': ['Manage', 'Gestionar'], 'Procurando outras integrações?': ['Looking for other integrations?', '¿Buscas otras integraciones?'], 'Sugerir integração ›': ['Suggest integration ›', 'Sugerir integración ›'],
    'Ganhe 50% de cada mensalidade paga por quem entrar pelo seu link, todo mês.': ['Earn 50% of every monthly fee paid by anyone who joins through your link, every month.', 'Gana el 50% de cada mensualidad pagada por quien entre con tu enlace, cada mes.'],
    'Ganhe 50% de cada mensalidade': ['Earn 50% of every monthly fee', 'Gana el 50% de cada mensualidad'],
    'Compartilhe seu link. Você recebe metade de cada mensalidade paga por quem entrar por ele, enquanto a pessoa continuar assinando.': ['Share your link. You get half of every monthly fee paid by anyone who joins through it, for as long as they keep subscribing.', 'Comparte tu enlace. Recibes la mitad de cada mensualidad pagada por quien entre con él, mientras siga suscrito.'],
    'Planos anuais também contam: você recebe 50% do valor pago.': ['Annual plans count too: you get 50% of the amount paid.', 'Los planes anuales también cuentan: recibes el 50% del valor pagado.'],
    'Compartilhe seu link da Stark': ['Share your Stark link', 'Comparte tu enlace de Stark'], 'Seu link de indicação': ['Your referral link', 'Tu enlace de recomendación'],
    'Quem se cadastrar por ele fica ligado à sua conta.': ['Anyone who signs up through it is linked to your account.', 'Quien se registre con él queda vinculado a tu cuenta.'],
    'Enviar no WhatsApp': ['Send on WhatsApp', 'Enviar por WhatsApp'], 'Enviar por e-mail': ['Send by email', 'Enviar por correo'], 'Painel e saque': ['Dashboard and withdrawal', 'Panel y retiro'],
    'Cadastros': ['Sign-ups', 'Registros'], 'Assinantes': ['Subscribers', 'Suscriptores'], 'Disponível': ['Available', 'Disponible'], 'Em análise': ['Under review', 'En revisión'], 'Já recebido': ['Already received', 'Ya recibido'],
    'Indicados': ['Referred', 'Referidos'], 'Comissões': ['Commissions', 'Comisiones'], 'Saques': ['Withdrawals', 'Retiros'], 'Saldo disponível': ['Available balance', 'Saldo disponible'], 'Chave Pix': ['Pix key', 'Clave Pix'],
    'Compartilhe seu link': ['Share your link', 'Comparte tu enlace'], 'A pessoa assina': ['They subscribe', 'La persona se suscribe'], 'Receba 50% todo mês': ['Get 50% every month', 'Recibe el 50% cada mes'],
    'Os recursos de operação são os mesmos em todos. O que muda é o tamanho do catálogo e o nível de automação. Cancele quando quiser.': ['Operating features are the same on all plans. What changes is catalog size and level of automation. Cancel anytime.', 'Los recursos de operación son los mismos en todos. Lo que cambia es el tamaño del catálogo y el nivel de automatización. Cancela cuando quieras.'],
    'Mensal': ['Monthly', 'Mensual'], 'Anual': ['Annual', 'Anual'], 'Seu plano': ['Your plan', 'Tu plan'], 'Seu plano atual': ['Your current plan', 'Tu plan actual'], 'Plano atual': ['Current plan', 'Plan actual'],
    'Para quem está começando': ['For those just starting', 'Para quien está empezando'], 'Para quem quer crescer': ['For those who want to grow', 'Para quien quiere crecer'], 'Para quem vende em volume': ['For those selling at volume', 'Para quien vende en volumen'],
    'Incluído': ['Included', 'Incluido'], 'Tudo do Start, mais': ['Everything in Start, plus', 'Todo de Start, más'], 'Tudo do Pro, mais': ['Everything in Pro, plus', 'Todo de Pro, más'], '/mês': ['/month', '/mes'],
    'Até 30 produtos no catálogo': ['Up to 30 products in the catalog', 'Hasta 30 productos en el catálogo'], 'Até 150 produtos no catálogo': ['Up to 150 products in the catalog', 'Hasta 150 productos en el catálogo'], 'Catálogo sem limite de produtos': ['Unlimited product catalog', 'Catálogo sin límite de productos'],
    'Pesquisa por nicho e importação em 1 clique': ['Niche search and 1-click import', 'Búsqueda por nicho e importación en 1 clic'], 'Rastreamento dos pedidos': ['Order tracking', 'Seguimiento de pedidos'], 'Monitor de preços e estoque ': ['Price and stock monitor', 'Monitor de precios y stock'],
    'Resposta automática a perguntas': ['Automatic replies to questions', 'Respuesta automática a preguntas'], 'Prioridade no suporte': ['Priority support', 'Prioridad en soporte'], 'Tudo do plano Pro incluído': ['Everything in the Pro plan included', 'Todo del plan Pro incluido'],
    'Faturamento e lucro em tempo real': ['Real-time revenue and profit', 'Facturación y beneficio en tiempo real'], 'Respostas sugeridas para avaliações': ['Suggested replies to reviews', 'Respuestas sugeridas para reseñas'],
    'Perfil': ['Profile', 'Perfil'], 'Seus dados de cadastro na Stark.': ['Your Stark registration details.', 'Tus datos de registro en Stark.'], 'Verificado': ['Verified', 'Verificado'], 'CPF/CNPJ': ['CPF/CNPJ', 'CPF/CNPJ'],
    'Acesso e segurança': ['Access and security', 'Acceso y seguridad'], 'Entrar com Google': ['Sign in with Google', 'Iniciar sesión con Google'], 'Senha': ['Password', 'Contraseña'], 'Alterar senha': ['Change password', 'Cambiar contraseña'],
    'Senha atual': ['Current password', 'Contraseña actual'], 'Nova senha': ['New password', 'Nueva contraseña'], 'Repita a nova senha': ['Repeat the new password', 'Repite la nueva contraseña'], 'Salvar senha': ['Save password', 'Guardar contraseña'], 'Mínimo de 8 caracteres': ['At least 8 characters', 'Mínimo 8 caracteres'],
    'Sua conta, sua operação e suas integrações, tudo em um lugar.': ['Your account, your operation and your integrations, all in one place.', 'Tu cuenta, tu operación y tus integraciones, todo en un lugar.'],
    'Aparência': ['Appearance', 'Apariencia'], 'Claro': ['Light', 'Claro'], 'Escuro': ['Dark', 'Oscuro'], 'Modo': ['Mode', 'Modo'], 'Tema': ['Theme', 'Tema'], 'Pessoal': ['Personal', 'Personal'], 'Loja': ['Store', 'Tienda'], 'Plano': ['Plan', 'Plan'], 'Ajuda': ['Help', 'Ayuda'],
    'Buscar nas configurações': ['Search settings', 'Buscar en configuración'], 'Acesso e senha': ['Access and password', 'Acceso y contraseña'], 'Minha loja': ['My store', 'Mi tienda'], 'Idioma e moeda': ['Language and currency', 'Idioma y moneda'], 'Idioma': ['Language', 'Idioma'],
    'Canais de venda': ['Sales channels', 'Canales de venta'], 'Plano e cobrança': ['Plan and billing', 'Plan y facturación'], 'Tutorial da plataforma': ['Platform tutorial', 'Tutorial de la plataforma'], 'Suporte pelo WhatsApp': ['WhatsApp support', 'Soporte por WhatsApp'],
    'Nova loja': ['New store', 'Nueva tienda'], 'Suas lojas': ['Your stores', 'Tus tiendas'], 'Criar loja': ['Create store', 'Crear tienda'], 'Nome da loja': ['Store name', 'Nombre de la tienda'], 'Nome da nova loja': ['New store name', 'Nombre de la nueva tienda'],
    'Usar esta loja': ['Use this store', 'Usar esta tienda'], 'Loja ativa': ['Active store', 'Tienda activa'], 'Loja criada': ['Store created', 'Tienda creada'], 'Novo nome da loja': ['New store name', 'Nuevo nombre de la tienda'], 'Renomear': ['Rename', 'Renombrar'],
    'Português (Brasil)': ['Portuguese (Brazil)', 'Portugués (Brasil)'], 'English': ['English', 'Inglés'], 'Español': ['Spanish', 'Español'], 'Notificações': ['Notifications', 'Notificaciones'], 'Sem notificações por enquanto.': ['No notifications yet.', 'Sin notificaciones por ahora.'],
    'Marcar como lidas': ['Mark as read', 'Marcar como leídas'], 'Sair': ['Sign out', 'Cerrar sesión'], 'Recolher barra lateral': ['Collapse sidebar', 'Contraer barra lateral'], 'Modo prévia': ['Preview mode', 'Modo vista previa'],
    'Plano anual': ['Annual plan', 'Plan anual'], 'Economize 50%': ['Save 50%', 'Ahorra 50%'], 'Fechar tutorial': ['Close tutorial', 'Cerrar tutorial'], 'Rever tutorial': ['Replay tutorial', 'Ver tutorial otra vez'],
    'Cole o link do produto': ['Paste the product link', 'Pega el enlace del producto'], 'De um link': ['From a link', 'Desde un enlace'], 'Qualquer loja': ['Any store', 'Cualquier tienda'], 'Da minha loja': ['From my store', 'De mi tienda'],
    'Importar selecionados': ['Import selected', 'Importar seleccionados'], 'Selecionar todos': ['Select all', 'Seleccionar todos'], 'Deixe a Stark importar': ['Let Stark import', 'Deja que Stark importe'], 'Nicho': ['Niche', 'Nicho'], 'Quantidade': ['Quantity', 'Cantidad'],
    'Publicar direto no Mercado Livre': ['Publish directly to Mercado Livre', 'Publicar directo en Mercado Libre'], 'Título': ['Title', 'Título'], 'Descrição': ['Description', 'Descripción'], 'Preço de venda (R$)': ['Sale price (R$)', 'Precio de venta (R$)'],
    'Conectar Mercado Livre': ['Connect Mercado Livre', 'Conectar Mercado Libre'], 'Conectado como': ['Connected as', 'Conectado como'], 'Nenhuma venda paga ainda': ['No paid sales yet', 'Aún no hay ventas pagadas'], 'Sem vendas ainda.': ['No sales yet.', 'Aún sin ventas.'],
    'Tudo respondido': ['All answered', 'Todo respondido'], 'Nenhuma pergunta pendente nos seus anúncios.': ['No pending questions on your listings.', 'Sin preguntas pendientes en tus anuncios.'], 'Status': ['Status', 'Estado'], 'Situação': ['Status', 'Situación'],
    'Falar com o suporte': ['Talk to support', 'Hablar con soporte'], 'Chamar no WhatsApp': ['Message on WhatsApp', 'Escribir por WhatsApp'], 'Assistente Stark': ['Stark Assistant', 'Asistente Stark'], 'Digite sua dúvida': ['Type your question', 'Escribe tu duda'], 'Fechar chat': ['Close chat', 'Cerrar chat'],
    'Bom dia': ['Good morning', 'Buenos días'], 'Boa tarde': ['Good afternoon', 'Buenas tardes'], 'Boa noite': ['Good evening', 'Buenas noches'], 'De': ['From', 'De'], 'Até': ['To', 'Hasta'], 'Aplicar período': ['Apply period', 'Aplicar período'], 'Selecionar período': ['Select period', 'Seleccionar período'],
    'Em uso': ['In use', 'En uso'], 'Escolher plano': ['Choose plan', 'Elegir plan'], 'Compare os planos': ['Compare plans', 'Compara los planes'], 'Cancelar ou trocar plano': ['Cancel or change plan', 'Cancelar o cambiar plan'], 'Pagar renovação': ['Pay renewal', 'Pagar renovación'], 'Sem plano': ['No plan', 'Sin plan'],
    'Vendas': ['Sales', 'Ventas'], 'Pedidos': ['Orders', 'Pedidos'], 'Buscar': ['Search', 'Buscar'], 'Resposta': ['Reply', 'Respuesta'], 'Ativa': ['Active', 'Activa'], 'Ver todas': ['View all', 'Ver todas'], 'Ver todos os apps': ['View all apps', 'Ver todas las apps'],
    'Imagem indisponível': ['Image unavailable', 'Imagen no disponible'], 'Nenhum fornecedor encontrado': ['No suppliers found', 'Ningún proveedor encontrado'], 'Nada encontrado.': ['Nothing found.', 'Nada encontrado.'], 'Buscando fornecedores...': ['Searching suppliers...', 'Buscando proveedores...']
  };
  var P = [
    [/^(\d+) vendas?$/, ['$1 sale(s)', '$1 venta(s)']], [/^(\d+) produtos?$/, ['$1 product(s)', '$1 producto(s)']], [/^(\d+) pedidos?$/, ['$1 order(s)', '$1 pedido(s)']],
    [/^(\d+) anúncios? importados?$/, ['$1 listing(s) imported', '$1 anuncio(s) importado(s)']], [/^Importar (\d+) anúncios?$/, ['Import $1 listing(s)', 'Importar $1 anuncio(s)']],
    [/^vs\. período anterior$/, ['vs. previous period', 'vs. período anterior']], [/^(.+) vs\. período anterior$/, ['$1 vs. previous period', '$1 vs. período anterior']],
    [/^Última consulta: (.+)$/, ['Last check: $1', 'Última consulta: $1']], [/^Venda #(.+)$/, ['Sale #$1', 'Venta #$1']], [/^(\d+) unidades?$/, ['$1 unit(s)', '$1 unidad(es)']],
    [/^Custo R\$ (.+)$/, ['Cost R$ $1', 'Costo R$ $1']], [/^(.+) vendidos$/, ['$1 sold', '$1 vendidos']], [/^há (\d+) min$/, ['$1 min ago', 'hace $1 min']], [/^há (\d+) h$/, ['$1 h ago', 'hace $1 h']],
    [/^Enviar (.+)$/, ['Send $1', 'Enviar $1']]
  ];
  var lang = 'pt'; try { lang = localStorage.getItem('stark-lang') || 'pt'; } catch (e) {}
  if (lang !== 'en' && lang !== 'es') lang = 'pt';
  var ix = lang === 'en' ? 0 : 1;
  var orig = new WeakMap(), busy = false;
  function tr(s) {
    var t = s.trim(); if (!t) return s;
    var d = D[t]; if (d) return s.replace(t, d[ix]);
    for (var i = 0; i < P.length; i++) { if (P[i][0].test(t)) return s.replace(t, t.replace(P[i][0], P[i][1][ix])); }
    return s;
  }
  var AT = ['placeholder', 'title', 'aria-label', 'alt'];
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
      var v = n.nodeValue, r = tr(v); if (r !== v) n.nodeValue = r;
    } else if (n.nodeType === 1) {
      if (/^(SCRIPT|STYLE)$/.test(n.nodeName)) return;
      AT.forEach(function (a) { var v = n.getAttribute(a); if (v) { var r = tr(v); if (r !== v) n.setAttribute(a, r); } });
      for (var c = n.firstChild; c; c = c.nextSibling) node(c);
    }
  }
  function run(root) { if (lang === 'pt') return; busy = true; try { node(root || document.body); } finally { busy = false; } }
  function set(l) { try { localStorage.setItem('stark-lang', l); } catch (e) {} try { document.cookie = 'sd_lang=' + l + ';path=/;max-age=31536000;samesite=lax'; } catch (e) {} location.reload(); }
  document.documentElement.lang = lang === 'en' ? 'en' : lang === 'es' ? 'es-419' : 'pt-BR';
  function boot() {
    run(document.body);
    if (lang === 'pt') return;
    new MutationObserver(function (ms) {
      if (busy) return; busy = true;
      try { ms.forEach(function (m) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') { var a = m.attributeName, v = m.target.getAttribute(a); if (v) { var r = tr(v); if (r !== v) m.target.setAttribute(a, r); } } else m.addedNodes.forEach(node); }); } finally { busy = false; }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: AT });
  }
  window.starkI18n = { lang: lang, set: set, run: run, t: function (s) { return lang === 'pt' ? s : tr(s); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
