# setup-local.ps1 — Cria os .env.local dos 4 apps a partir de valores compartilhados.
# Uso (no PowerShell, dentro da pasta jarvis-growth-engine):
#   .\setup-local.ps1
#
# Equivalente Windows do setup-local.sh (que é bash e não roda no PowerShell).
# Pergunta os valores UMA vez (Supabase, Anthropic, etc) e distribui para
# cada app automaticamente, já com as portas certas nas URLs cruzadas.

Write-Host "===============================================================" -ForegroundColor Cyan
Write-Host "Jarvis Growth Engine - Setup Local (Windows)" -ForegroundColor Cyan
Write-Host "===============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Isso vai criar o .env.local de cada um dos 4 apps."
Write-Host "Pressione Enter para pular qualquer valor opcional."
Write-Host ""

$SUPABASE_URL = Read-Host "NEXT_PUBLIC_SUPABASE_URL"
$SUPABASE_ANON_KEY = Read-Host "NEXT_PUBLIC_SUPABASE_ANON_KEY"
$SUPABASE_SERVICE_KEY = Read-Host "SUPABASE_SERVICE_ROLE_KEY"
$ANTHROPIC_KEY = Read-Host "ANTHROPIC_API_KEY"

Write-Host ""
Write-Host "--- Opcionais (Enter para pular) ---"
$STRIPE_KEY = Read-Host "STRIPE_SECRET_KEY"
$WA_PHONE_ID = Read-Host "WHATSAPP_PHONE_NUMBER_ID"
$WA_TOKEN = Read-Host "WHATSAPP_API_TOKEN"
$WA_VERIFY = Read-Host "WHATSAPP_WEBHOOK_VERIFY_TOKEN"
$META_TOKEN = Read-Host "META_ACCESS_TOKEN"
$META_BIZ_ID = Read-Host "META_BUSINESS_ACCOUNT_ID"
$META_AD_ID = Read-Host "META_AD_ACCOUNT_ID"
$N8N_URL = Read-Host "N8N_WEBHOOK_URL"
$N8N_KEY = Read-Host "N8N_API_KEY"

$CRON_SECRET = [System.Guid]::NewGuid().ToString("N")

Write-Host ""
Write-Host "1) Criando apps/growth-dashboard/.env.local..." -ForegroundColor Yellow
@"
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
WHATSAPP_PHONE_NUMBER_ID=$WA_PHONE_ID
WHATSAPP_API_TOKEN=$WA_TOKEN
WHATSAPP_WEBHOOK_VERIFY_TOKEN=$WA_VERIFY
CRON_SECRET=$CRON_SECRET
N8N_WEBHOOK_URL=$N8N_URL
N8N_API_KEY=$N8N_KEY
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
"@ | Set-Content -Path "apps\growth-dashboard\.env.local" -Encoding UTF8

Write-Host "2) Criando apps/sales-crm/.env.local..." -ForegroundColor Yellow
@"
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
STRIPE_SECRET_KEY=$STRIPE_KEY
N8N_WEBHOOK_URL=$N8N_URL
N8N_API_KEY=$N8N_KEY
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
"@ | Set-Content -Path "apps\sales-crm\.env.local" -Encoding UTF8

Write-Host "3) Criando apps/content-studio/.env.local..." -ForegroundColor Yellow
@"
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
"@ | Set-Content -Path "apps\content-studio\.env.local" -Encoding UTF8

Write-Host "4) Criando apps/campaign-manager/.env.local..." -ForegroundColor Yellow
@"
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
META_ACCESS_TOKEN=$META_TOKEN
META_BUSINESS_ACCOUNT_ID=$META_BIZ_ID
META_AD_ACCOUNT_ID=$META_AD_ID
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
"@ | Set-Content -Path "apps\campaign-manager\.env.local" -Encoding UTF8

Write-Host ""
Write-Host "OK! 4 arquivos .env.local criados." -ForegroundColor Green
Write-Host ""
Write-Host "IMPORTANTE: pare o servidor atual (Ctrl+C na janela do npm run dev)"
Write-Host "e rode 'npm run dev' de novo -- variaveis de ambiente so sao lidas"
Write-Host "quando o servidor Next.js inicia."
Write-Host ""
Write-Host "Proximo passo:"
Write-Host "  npm run dev"
