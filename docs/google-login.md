# Login com Google

O cadastro e a entrada usam autorização no servidor, com estado assinado, PKCE e cookies HttpOnly/Secure de curta duração. A identidade é consultada diretamente no endpoint HTTPS UserInfo do Google. Nenhum token Google é salvo no navegador ou banco.

## Ativar

1. Aplique `migrations/0008_google_identities.sql` ao D1 (local e produção conforme o ambiente).
2. No Google Cloud, crie um cliente OAuth do tipo **Aplicativo da Web** e configure a tela de consentimento.
3. Cadastre exatamente `https://starkdrop.online/api/auth/google/callback` como URI de redirecionamento autorizada. Em outro ambiente, use a origem de `APP_URL` seguida de `/api/auth/google/callback`.
4. Configure `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` como secrets do Worker. Não coloque o segredo no repositório. `APP_URL` e `SESSION_SECRET` também precisam estar configurados.
5. Publique o Worker e teste cadastro, cancelamento e nova entrada com uma conta permitida pela tela de consentimento. Use HTTPS: os cookies têm o prefixo `__Host-`.

Sem as duas credenciais, o cadastro mostra a opção Google indisponível e mantém o cadastro por e-mail. A entrada mostra o botão apenas quando a opção está configurada.

## Comportamento

- Novos usuários confirmam Google e depois informam nome, telefone e CPF para a assinatura. A identidade Google e a conta são gravadas na mesma transação D1.
- Usuários Google já cadastrados recebem a sessão Stark e seguem para o painel ou escolha de plano conforme a assinatura.
- Um e-mail que já possui conta com senha não é vinculado automaticamente. O usuário recebe uma orientação para entrar com a senha existente.
- As respostas do questionário e a escolha de plano permanecem na sessão do navegador durante o redirecionamento. A seleção de preferências não ativa automações nem conecta marketplaces.
- Hoje, a integração operacional implementada é Mercado Livre. Outros canais no questionário representam interesse, com aviso explícito de indisponibilidade da conexão automática.

Referências: [OAuth para aplicações Web](https://developers.google.com/identity/protocols/oauth2/web-server), [OpenID Connect e UserInfo](https://developers.google.com/identity/openid-connect/openid-connect).
