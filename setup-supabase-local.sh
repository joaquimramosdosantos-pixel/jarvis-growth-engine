#!/bin/bash
# setup-supabase-local.sh — Sobe um Supabase 100% local (Docker) e já
# configura os 4 apps com as credenciais geradas automaticamente.
#
# Uso: bash setup-supabase-local.sh
#
# Pré-requisitos: Docker rodando + Supabase CLI instalado.
# Instalar CLI: https://supabase.com/docs/guides/cli/getting-started
#   npm install -g supabase
#   (ou) brew install supabase/tap/supabase

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}ℹ${NC} $1"; }
log_success() { echo -e "${GREEN}✓${NC} $1"; }
log_warning() { echo -e "${YELLOW}⚠${NC} $1"; }
log_error() { echo -e "${RED}✗${NC} $1"; }

echo "═══════════════════════════════════════════════════════════"
echo "🐳 Jarvis Growth Engine — Supabase Local"
echo "═══════════════════════════════════════════════════════════"
echo ""

# 1. Verificar Docker
log_info "Verificando Docker..."
if ! command -v docker &> /dev/null; then
  log_error "Docker não encontrado. Instale em https://docker.com/get-started"
  exit 1
fi
if ! docker info &> /dev/null; then
  log_error "Docker não está rodando. Abra o Docker Desktop e tente de novo."
  exit 1
fi
log_success "Docker rodando"
echo ""

# 2. Verificar Supabase CLI
log_info "Verificando Supabase CLI..."
if ! command -v supabase &> /dev/null; then
  log_warning "Supabase CLI não encontrado. Instalando via npm..."
  npm install -g supabase
fi
log_success "Supabase CLI pronto ($(supabase --version))"
echo ""

# 3. Subir o Supabase local (baixa e inicia os containers na primeira vez —
#    pode demorar alguns minutos)
log_info "Subindo Supabase local (Postgres, Auth, Studio, API)..."
log_warning "Primeira vez pode demorar 2-5 min baixando as imagens Docker"
supabase start

echo ""
log_info "Aplicando schema + migrations + dados de demonstração..."
supabase db reset
log_success "Banco de dados pronto com dados de demonstração"
echo ""

# 4. Extrair credenciais do `supabase status`
log_info "Extraindo credenciais..."
STATUS=$(supabase status -o json)

SUPABASE_URL=$(echo "$STATUS" | grep -o '"API_URL":"[^"]*"' | cut -d'"' -f4)
ANON_KEY=$(echo "$STATUS" | grep -o '"ANON_KEY":"[^"]*"' | cut -d'"' -f4)
SERVICE_ROLE_KEY=$(echo "$STATUS" | grep -o '"SERVICE_ROLE_KEY":"[^"]*"' | cut -d'"' -f4)
STUDIO_URL=$(echo "$STATUS" | grep -o '"STUDIO_URL":"[^"]*"' | cut -d'"' -f4)

if [ -z "$SUPABASE_URL" ] || [ -z "$ANON_KEY" ]; then
  log_error "Não consegui extrair as credenciais automaticamente."
  log_warning "Rode 'supabase status' manualmente e preencha os .env.local à mão."
  exit 1
fi

log_success "Credenciais extraídas"
echo ""
echo "   API URL:      $SUPABASE_URL"
echo "   Studio (UI):  $STUDIO_URL"
echo ""

# 5. Pede só a Anthropic key (o resto é opcional e pode ficar em branco)
read -p "ANTHROPIC_API_KEY (necessária para os agentes funcionarem): " ANTHROPIC_KEY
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
log_info "Escrevendo os 4 .env.local..."

cat > apps/growth-dashboard/.env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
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

cat > apps/sales-crm/.env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
STRIPE_SECRET_KEY=$STRIPE_KEY
N8N_WEBHOOK_URL=$N8N_URL
N8N_API_KEY=$N8N_KEY
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
EOF

cat > apps/content-studio/.env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
EOF

cat > apps/campaign-manager/.env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
ANTHROPIC_API_KEY=$ANTHROPIC_KEY
META_ACCESS_TOKEN=$META_TOKEN
META_BUSINESS_ACCOUNT_ID=$META_BIZ_ID
META_AD_ACCOUNT_ID=$META_AD_ID
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
EOF

log_success "4 arquivos .env.local criados"
echo ""
echo "═══════════════════════════════════════════════════════════"
log_success "SUPABASE LOCAL PRONTO!"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📊 Studio (interface visual do banco): $STUDIO_URL"
echo "📧 Inbucket (emails de confirmação de cadastro): http://localhost:54324"
echo ""
echo "O banco já vem com 5 leads de demonstração em estágios diferentes"
echo "do pipeline, uma campanha ativa e uma venda fechada — para você ver"
echo "o dashboard populado imediatamente."
echo ""
echo "Próximo passo:"
echo "  npm run dev"
echo ""
echo "Depois acesse http://localhost:3001/login e crie sua conta local"
echo "(o email de confirmação cai no Inbucket acima, não é enviado de verdade)."
echo ""
echo "Para parar o Supabase local depois:"
echo "  supabase stop"
echo ""
echo "Para resetar o banco (apaga tudo e reaplica schema + seed):"
echo "  supabase db reset"
echo "═══════════════════════════════════════════════════════════"
