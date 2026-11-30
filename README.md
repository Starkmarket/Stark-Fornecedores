# Stark Dropship

Landing + painel: ranking de fornecedores do Mercado Livre, importação com margem e publicação na conta do lojista (OAuth).

Segredos (nunca no repo): `wrangler secret put ML_CLIENT_ID`, `ML_CLIENT_SECRET`, `SESSION_SECRET`.
Criar D1: `wrangler d1 create stark-dropship`, colocar o id em `wrangler.jsonc`, `wrangler d1 migrations apply stark-dropship --remote`.
Redirect URI no app do ML: `{APP_URL}/api/ml/callback`.
`npm test` (pontuação) · `npm run typecheck`.
Não testado contra a API real: a sandbox não alcança api.mercadolibre.com.

## Configuração (v2)

Secrets (`wrangler secret put`): `ML_CLIENT_ID`, `ML_CLIENT_SECRET`, `SESSION_SECRET`, `APPLYFY_PUBLIC_KEY`, `APPLYFY_SECRET_KEY`, opcional `ANTHROPIC_API_KEY` (rascunho de respostas).
Banco: `wrangler d1 migrations apply stark-fornecedores --remote` (migrations 0001–0004).
Cron `*/5 * * * *` responde perguntas automaticamente. Redirect URI do app ML: `{APP_URL}/api/ml/callback`.

## Limites conhecidos
- Compra no fornecedor não é automatizada: o painel entrega endereço do comprador, link do fornecedor e status.
- Avaliações do ML não aceitam resposta por API: a Stark gera o texto para copiar.
- Integrações ML e Applyfy ainda não foram testadas contra as APIs reais.
- Applyfy não tem endpoint de cancelamento; renovação Pix exige pagar o link enviado por e-mail.
