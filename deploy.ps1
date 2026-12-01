# Uso: .\deploy.ps1 -Domain exemplo.com.br
# Requer: Node, e o dominio ja adicionado na sua conta Cloudflare. Os segredos sao digitados por voce no terminal.
param([Parameter(Mandatory=$true)][string]$Domain)
$ErrorActionPreference='Stop'
npm install
npx wrangler login
$cfg = Get-Content wrangler.jsonc -Raw
if ($cfg -match 'TROCAR_PELO_ID_DO_D1') {
  $out = npx wrangler d1 create stark-dropship 2>&1 | Out-String
  Write-Host $out
  if ($out -match '"?database_id"?\s*[:=]\s*"([0-9a-f-]{36})"') { $cfg = $cfg -replace 'TROCAR_PELO_ID_DO_D1',$Matches[1] } else { throw 'Copie o database_id acima para o wrangler.jsonc e rode de novo.' }
}
$cfg = $cfg -replace '"APP_URL":\s*"[^"]*"', ('"APP_URL": "https://' + $Domain + '"')
if ($cfg -notmatch '"routes"') { $cfg = $cfg -replace '"triggers"', ('"routes": [{ "pattern": "' + $Domain + '", "custom_domain": true }],' + "`n  " + '"triggers"') }
Set-Content wrangler.jsonc $cfg -NoNewline
npx wrangler d1 migrations apply stark-dropship --remote
foreach ($s in 'ML_CLIENT_ID','ML_CLIENT_SECRET','SESSION_SECRET','APPLYFY_PUBLIC_KEY','APPLYFY_SECRET_KEY') { Write-Host "Cole o valor de ${s}:"; npx wrangler secret put $s }
npx wrangler deploy
Write-Host "Pronto. No app do Mercado Livre use o Redirect URI: https://$Domain/api/ml/callback"
