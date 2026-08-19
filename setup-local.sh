#!/bin/bash
# setup-local.sh — Cria os .env.local dos 4 apps a partir de valores compartilhados.
# Uso: bash setup-local.sh
#
# Ele pergunta os valores UMA vez (Supabase, Anthropic, etc) e distribui para
# cada app automaticamente, já com as portas certas nas URLs cruzadas.

set -e

echo "═══════════════════════════════════════════════════════════"
echo "🚀 Jarvis Growth Engine — Setup Local"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "Isso vai criar o .env.local de cada um dos 4 apps."
echo "Pressione Enter para pular qualquer valor opcional."
echo ""

read -p "NEXT_PUBLIC_SUPABASE_URL: " SUPABASE_URL
read -p "NEXT_PUBLIC_SUPABASE_ANON_KEY: " SUPABASE_ANON_KEY
read -p "SUPABASE_SERVICE_ROLE_KEY: " SUPABASE_SERVICE_KEY
read -p "ANTHROPIC_API_KEY: " ANTHROPIC_KEY
echo ""
echo "--- Opcionais (Enter para pular) ---"
read -p "STRIPE_SECRET_KEY: " STRIPE_KEY
read -p "WHATSAPP_PHONE_NUMBER_ID: " WA_PHONE_ID
read -p "WHATSAPP_API_TOKEN: " WA_TOKEN
read -p "WHATSAPP_WEBHOOK_VERIFY_TOKEN: " WA_VERIFY
read -p "META_ACCESS_TOKEN: " META_TOKEN
read -p "META_BUSINESS_ACCOUNT_ID: " META_BIZ_ID
read -p "META_AD_ACCOUNT_ID: " META_AD_ID
read -p "N8N_WEBHOOK_URL: " N8N_URL
read -p "N8N_API_KEY: " N8N_KEY

CRON_SECRET=$(openssl rand -hex 16 2>/dev/null || echo "troque-este-valor-$(date +%s)")

echo ""
echo "1️⃣  Criando apps/growth-dashboard/.env.local..."
cat > apps/growth-dashboard/.env.local << EOF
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
EOF

echo "2️⃣  Criando apps/sales-crm/.env.local..."
cat > apps/sales-crm/.env.local << EOF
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
EOF

echo "3️⃣  Criando apps/content-studio/.env.local..."
cat > apps/content-studio/.env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
EOF

echo "4️⃣  Criando apps/campaign-manager/.env.local..."
cat > apps/campaign-manager/.env.local << EOF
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
EOF

echo ""
echo "✅ Pronto! 4 arquivos .env.local criados."
echo ""
echo "Próximo passo:"
echo "  npm install"
echo "  npm run dev"
echo ""
echo "Isso sobe os 4 apps ao mesmo tempo (via Turbo):"
echo "  http://localhost:3001  (growth-dashboard)"
echo "  http://localhost:3002  (sales-crm)"
echo "  http://localhost:3003  (content-studio)"
echo "  http://localhost:3004  (campaign-manager)"
