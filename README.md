# Stark Dropship

Landing + painel: ranking de fornecedores do Mercado Livre, importação com margem e publicação na conta do lojista (OAuth).

Segredos (nunca no repo): `wrangler secret put ML_CLIENT_ID`, `ML_CLIENT_SECRET`, `SESSION_SECRET`.
Criar D1: `wrangler d1 create stark-dropship`, colocar o id em `wrangler.jsonc`, `wrangler d1 migrations apply stark-dropship --remote`.
Redirect URI no app do ML: `{APP_URL}/api/ml/callback`.
`npm test` (pontuação) · `npm run typecheck`.
Não testado contra a API real: a sandbox não alcança api.mercadolibre.com.
