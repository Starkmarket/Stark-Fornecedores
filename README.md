# Stark Dropship

Landing + painel: ranking de fornecedores do Mercado Livre, importação com margem e publicação na conta do lojista (OAuth).

Segredos (nunca no repo): `wrangler secret put ML_CLIENT_ID`, `ML_CLIENT_SECRET`, `SESSION_SECRET`.
Criar D1: `wrangler d1 create stark-dropship`, colocar o id em `wrangler.jsonc`, `wrangler d1 migrations apply stark-dropship --remote`.
Redirect URI no app do ML: `{APP_URL}/api/ml/callback`.
`npm test` (pontuação) · `npm run typecheck`.
Não testado contra a API real: a sandbox não alcança api.mercadolibre.com.

## Configuração (v2)

Secrets (`wrangler secret put`): `ML_CLIENT_ID`, `ML_CLIENT_SECRET`, `SESSION_SECRET`, `APPLYFY_PUBLIC_KEY`, `APPLYFY_SECRET_KEY`, opcional `ANTHROPIC_API_KEY` (rascunho de respostas).
Banco: `wrangler d1 migrations apply stark-dropship --remote` (migrations 0001–0006).
Cron `*/5 * * * *` responde perguntas automaticamente. Redirect URI do app ML: `{APP_URL}/api/ml/callback`.

## Limites conhecidos
- Compra no fornecedor não é automatizada: o painel entrega endereço do comprador, link do fornecedor e status.
- Avaliações do ML não aceitam resposta por API: a Stark gera o texto para copiar.
- Integrações ML e Applyfy ainda não foram testadas contra as APIs reais.
- Applyfy não tem endpoint de cancelamento; renovação Pix exige pagar o link enviado por e-mail.

## Áreas da operação

A primeira seção da landing (vídeo e chamada inicial) foi preservada. As seções abaixo apresentam os recursos, calculadora interativa, planos e quiz, com cards deslizáveis no celular, animações de entrada e respeito a movimento reduzido. O painel mantém a identidade escura e oferece busca de fornecedores, importação individual, calculadora de margem líquida, monitor de custos/estoque, rastreamento, avaliações e notas privadas. As imagens dos produtos vêm dos anúncios do Mercado Livre; não há depoimentos fictícios. A logo foi obtida do CDN oficial do Mercado Livre e não indica afiliação.

- Para ativar os recursos que dependem do banco, aplique a migração [0006_operations.sql](migrations/0006_operations.sql) no D1 configurado. A configuração versionada ainda contém um identificador de banco de exemplo.
- É possível publicar a interface antes da migração: as novas APIs detectam o esquema pendente e exibem uma mensagem de configuração, sem escrever no banco. O cron de catálogo aguarda o esquema e suas falhas não interrompem o atendimento automático. Para ativar notas, avaliações privadas e monitor, aplique a migração posteriormente.
- O cron consulta até 20 produtos por execução, priorizando os menos recentemente consultados. A frequência por produto depende do tamanho do catálogo global. A data e os erros ficam visíveis no monitor.
- Atualizar o estoque de anúncios publicados exige ativação individual. Usa a quantidade informada pela API do fornecedor, que pode ser aproximada. Produtos de origem inativos enviam quantidade zero; falhas mantêm os dados anteriores e exibem erro. O monitor nunca altera o preço de venda.
- Rastreamento consulta pedidos e remessas reais a cada minuto enquanto a área de pedidos está aberta; não envia notificações em segundo plano. A tela existente consulta até 15 pedidos pagos entre os 30 pedidos mais recentes do período de 30 dias.
- Avaliações de produtos são uma amostra de até cinco comentários por anúncio, para até 20 anúncios. As notas de fornecedores são privadas por conta e não são publicadas no Mercado Livre.
- Notas são anotações internas, sem emissão de NF-e. Emissão fiscal e troca/cancelamento automático de assinatura não estão implementados.
- Os preços dos planos foram mantidos. A comparação interna explica que os limites incluem rascunhos; todos os planos têm os mesmos recursos de operação. O quiz salva apenas respostas e etapa na sessão do navegador, nunca dados de pagamento.

Validação: `npm test` cobre reputação, isolamento das notas, validação de avaliações e sincronização de estoque; `npm run typecheck` valida o backend. OAuth, publicação, estoque e cobrança precisam de validação com credenciais reais antes de uso em produção.
