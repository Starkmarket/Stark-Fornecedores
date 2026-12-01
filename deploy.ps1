# Uso: .\deploy.ps1 -Domain exemplo.com.br
# Requer: Node, e o dominio ja adicionado na sua conta Cloudflare. Os segredos sao digitados por voce no terminal.
param([Parameter(Mandatory=$true)][string]$Domain)
$ErrorActionPreference='Stop'
npm install
npx wrangler login
$cfg = Get-Content wrangler.jsonc -Raw
if ($cfg -match 'TROCAR_PELO_ID_DO_D1') {
  $ErrorActionPreference='Continue'
  $out = npx wrangler d1 create stark-dropship 2>&1 | Out-String
  if ($out -notmatch '"?database_id"?\s*[:=]\s*"([0-9a-f-]{36})"') {
    Write-Host 'Banco ja existe, buscando o id...'
    $lst = npx wrangler d1 list --json 2>$null | Out-String
    $db = ($lst | ConvertFrom-Json) | Where-Object { $_.name -eq 'stark-dropship' } | Select-Object -First 1
    if (-not $db) { throw 'Nao achei o banco stark-dropship. Copie o database_id para o wrangler.jsonc.' }
    $id = $db.uuid
  } else { $id = $Matches[1] }
  $ErrorActionPreference='Stop'
  $cfg = $cfg -replace 'TROCAR_PELO_ID_DO_D1',$id
}
$cfg = $cfg -replace '"APP_URL":\s*"[^"]*"', ('"APP_URL": "https://' + $Domain + '"')
if ($cfg -notmatch '"routes"') { $cfg = $cfg -replace '"triggers"', ('"routes": [{ "pattern": "' + $Domain + '", "custom_domain": true }],' + "`n  " + '"triggers"') }
Set-Content wrangler.jsonc $cfg -NoNewline
npx wrangler d1 migrations apply stark-dropship --remote
foreach ($s in 'ML_CLIENT_ID','ML_CLIENT_SECRET','SESSION_SECRET','APPLYFY_PUBLIC_KEY','APPLYFY_SECRET_KEY') { Write-Host "Cole o valor de ${s}:"; npx wrangler secret put $s }
npx wrangler deploy
Write-Host "Pronto. No app do Mercado Livre use o Redirect URI: https://$Domain/api/ml/callback"
