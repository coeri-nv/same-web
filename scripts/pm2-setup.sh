#!/usr/bin/env bash
#
# ==============================================================================
# 🚀 PM2 Setup — SAME Web (Linux / macOS / WSL)
# ==============================================================================
# Uso:    chmod +x scripts/pm2-setup.sh && ./scripts/pm2-setup.sh
# Motor:  Next.js + pnpm + Node.js
#
# Este script faz a implantação completa em produção:
#   1. Verifica TODAS as ferramentas necessárias (Git, Node.js, pnpm, PM2)
#   2. Valida o .env com checagens detalhadas (BACKEND_API_URL)
#   3. Cria diretórios de logs
#   4. Instala dependências
#   5. Compila build de produção (next build)
#   6. Inicia no PM2 e salva dump
#   7. Verifica saúde da aplicação
# ==============================================================================

set -euo pipefail

# ── Cores ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

PASS="${GREEN}[✓]${NC}"
FAIL="${RED}[✗]${NC}"
WARN="${YELLOW}[!]${NC}"
INFO="${CYAN}[i]${NC}"
HINT="${BOLD}[→]${NC}"

# ── Utilitários ──────────────────────────────────────────────────────────────
info()    { echo -e "  ${INFO} $1"; }
success() { echo -e "  ${PASS} $1"; }
warn()    { echo -e "  ${WARN} $1"; }
error()   { echo -e "  ${FAIL} $1"; }
hint()    { echo -e "  ${HINT} $1"; }
header()  { echo -e "\n${BLUE}${BOLD}══ $1 ══${NC}\n"; }

# ── Diretório do projeto ─────────────────────────────────────────────────────
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

echo -e "${BOLD}
╔═══════════════════════════════════════════════════╗
║    🚀  SAME Web — Setup de Produção (PM2)         ║
║    ${CYAN}Next.js + pnpm + Node.js${NC}${BOLD}                     ║
╚═══════════════════════════════════════════════════╝${NC}
"

# ==============================================================================
# FASE 1 — Verificação de Ferramentas
# ==============================================================================
header "FASE 1/7 — Verificando Ferramentas"

ALL_OK=true

#── 1.1 Git ───────────────────────────────────────────────────────────────────
if command -v git &>/dev/null; then
  GIT_VER=$(git --version | head -1)
  success "Git: ${GIT_VER}"
else
  error "Git: NÃO ENCONTRADO"
  hint "Instale: https://git-scm.com/downloads"
  hint "Ubuntu: sudo apt install git"
  hint "macOS:  brew install git"
  ALL_OK=false
fi

#── 1.2 Node.js ───────────────────────────────────────────────────────────────
if command -v node &>/dev/null; then
  NODE_VER=$(node --version)
  success "Node.js: ${NODE_VER}"

  # Verificar versão mínima (20.9.0 exigido pelo Next.js 16)
  NODE_MAJOR=$(echo "$NODE_VER" | sed 's/v//' | cut -d. -f1)
  NODE_MINOR=$(echo "$NODE_VER" | sed 's/v//' | cut -d. -f2)
  if [ "$NODE_MAJOR" -lt 20 ] || { [ "$NODE_MAJOR" -eq 20 ] && [ "$NODE_MINOR" -lt 9 ]; }; then
    error "Next.js 16 requer Node.js >= 20.9.0 — versão detectada: ${NODE_VER}"
    hint "Atualize: https://nodejs.org/"
    ALL_OK=false
  fi
else
  error "Node.js: NÃO ENCONTRADO"
  hint "Instale: https://nodejs.org/"
  ALL_OK=false
fi

#── 1.3 pnpm ──────────────────────────────────────────────────────────────────
if command -v pnpm &>/dev/null; then
  PNPM_VER=$(pnpm --version)
  success "pnpm: ${PNPM_VER}"
else
  warn "pnpm: NÃO ENCONTRADO — instalando globalmente..."
  echo ""
  npm install -g pnpm
  if ! command -v pnpm &>/dev/null; then
    error "Falha ao instalar pnpm"
    hint "Tente: npm install -g pnpm"
    ALL_OK=false
  else
    PNPM_VER=$(pnpm --version)
    success "pnpm instalado: ${PNPM_VER}"
  fi
fi

#── 1.4 PM2 ───────────────────────────────────────────────────────────────────
if command -v pm2 &>/dev/null; then
  PM2_VER=$(pm2 --version 2>/dev/null | tail -1)
  success "PM2: ${PM2_VER}"
else
  warn "PM2: NÃO ENCONTRADO — instalando globalmente..."
  echo ""
  npm install -g pm2
  if ! command -v pm2 &>/dev/null; then
    error "Falha ao instalar PM2"
    hint "Tente: sudo npm install -g pm2"
    ALL_OK=false
  else
    PM2_VER=$(pm2 --version 2>/dev/null | tail -1)
    success "PM2 instalado: ${PM2_VER}"
  fi
fi

echo ""
if [ "$ALL_OK" = false ]; then
  echo -e "${RED}${BOLD}  ✗ Ferramentas essenciais ausentes. Instale-as primeiro.${NC}"
  exit 1
fi
success "Todas as ferramentas essenciais estão instaladas!"

# ==============================================================================
# FASE 2 — Verificação do .env
# ==============================================================================
header "FASE 2/7 — Verificando .env"

ENV_OK=true

if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    warn ".env não encontrado. Criando a partir de .env.example..."
    cp .env.example .env
    echo ""
    echo -e "${YELLOW}${BOLD}╔═══════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}${BOLD}║  EDITE O ARQUIVO .env                            ║${NC}"
    echo -e "${YELLOW}${BOLD}║  Preencha a BACKEND_API_URL correta               ║${NC}"
    echo -e "${YELLOW}${BOLD}║  Depois execute este script novamente             ║${NC}"
    echo -e "${YELLOW}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
    echo ""
    cat .env.example
    echo ""
    exit 1
  else
    error ".env.example NÃO encontrado"
    hint "O projeto pode estar corrompido ou incompleto"
    exit 1
  fi
fi

success "Arquivo .env existe"

# Validar BACKEND_API_URL
if grep -q "BACKEND_API_URL" .env 2>/dev/null; then
  success "BACKEND_API_URL: configurada"

  # 🛡️ Bloqueio de produção: porta 3001 = desenvolvimento do backend.
  # O guard-backend-url.sh também protege os scripts npm (pm2:start/restart).
  if bash scripts/guard-backend-url.sh; then
    # Avisos informativos (não bloqueiam) — a URL EFETIVA de produção vem do
    # ecosystem.config.js (padrão 8081, configurável); o .env é só fallback.
    if grep -qi "SEU_BACKEND_URL\|your_backend_url\|CHANGE_ME" .env 2>/dev/null; then
      warn "BACKEND_API_URL contém placeholder no .env"
      hint "Defina a URL real do backend (ex.: https://api.suaempresa.com) ou use o padrão http://localhost:8081"
    elif grep -qi "localhost:3001" .env 2>/dev/null; then
      info "BACKEND_API_URL=localhost:3001 no .env é a URL de DEV — produção usará a injetada pelo PM2 (8081)"
    elif grep -qi "localhost:[0-9]*" .env 2>/dev/null; then
      info "BACKEND_API_URL local no .env — produção usará a URL injetada pelo PM2 (8081)"
    fi
  else
    ENV_OK=false
  fi
else
  error "BACKEND_API_URL: NÃO CONFIGURADA"
  hint "Adicione no .env: BACKEND_API_URL=http://localhost:8081"
  ENV_OK=false
fi

# Verificar NODE_ENV
if grep -q "NODE_ENV=development" .env 2>/dev/null; then
  warn "NODE_ENV=development no .env"
  info "O PM2 vai sobrescrever para production automaticamente"
fi

# A porta é FIXA e gerenciada pelo PM2 (ecosystem.config.js → 8080).
# Qualquer PORT no .env é ignorada em produção para evitar conflitos.
PORT=8080
success "PORT=${PORT} (fixa — gerenciada pelo PM2)"

# Interface de escuta: o ecosystem.config.js lê BIND_HOST do .env e aplica no
# `next start -H`. Sem a variável, o padrão é 0.0.0.0 (acessível na rede).
BIND_HOST=$(grep -E '^BIND_HOST=' .env 2>/dev/null | tail -1 | cut -d= -f2- | sed -E "s/^[\"']+//; s/[\"']+$//" | tr -d '\r' | xargs || true)
BIND_HOST="${BIND_HOST:-0.0.0.0}"
if [ "$BIND_HOST" = "127.0.0.1" ] || [ "$BIND_HOST" = "localhost" ]; then
  success "BIND_HOST=${BIND_HOST} (apenas esta máquina)"
  hint "Para acessar pela rede: BIND_HOST=0.0.0.0 no .env + pm2 restart ecosystem.config.js"
else
  success "BIND_HOST=${BIND_HOST} (acessível na rede)"
  hint "Para restringir à máquina local: BIND_HOST=127.0.0.1 no .env + pm2 restart ecosystem.config.js"
fi

echo ""

if [ "$ENV_OK" = false ]; then
  error "Corrija o .env e execute novamente"
  exit 1
fi

# ==============================================================================
# FASE 3 — Diretório de Logs
# ==============================================================================
header "FASE 3/7 — Preparando Diretórios"

mkdir -p logs/pid && success "Diretório logs/ criado" || {
  error "Não foi possível criar logs/"
  exit 1
}

# ==============================================================================
# FASE 4 — Instalar Dependências
# ==============================================================================
header "FASE 4/7 — Instalando Dependências"

info "pnpm install..."
pnpm install || {
  error "Falha ao instalar dependências"
  hint "Verifique sua conexão com a internet"
  hint "Tente: rm -rf node_modules && pnpm install"
  exit 1
}
success "Dependências instaladas"

# ==============================================================================
# FASE 5 — Build de Produção
# ==============================================================================
header "FASE 5/7 — Compilando Build"

info "pnpm build (next build)..."
echo ""
pnpm build || {
  error "Falha no build"
  hint "Verifique erros de compilação acima"
  exit 1
}
echo ""
success "Build de produção concluído (.next/)"

# ==============================================================================
# FASE 6 — Iniciar no PM2
# ==============================================================================
header "FASE 6/7 — Iniciando no PM2"

# Para instância anterior, se existir
pm2 delete ecosystem.config.js 2>/dev/null || true

info "pm2 start ecosystem.config.js..."
echo ""
pm2 start ecosystem.config.js || {
  error "Falha ao iniciar no PM2"
  hint "Verifique: pm2 logs same-web"
  exit 1
}
echo ""
success "Aplicação iniciada no PM2!"

# Salvar lista
info "Salvando lista de processos (pm2 save)..."
pm2 save &>/dev/null
success "Processo salvo — restart automático no boot configurado"

info "Para startup automático ao ligar o servidor:"
hint "pm2 startup"
echo ""

# ==============================================================================
# FASE 7 — Verificação de Saúde
# ==============================================================================
header "FASE 7/7 — Verificando Saúde"

info "Aguardando aplicação iniciar..."
sleep 5

if pm2 show same-web 2>/dev/null | grep -q "online"; then
  echo ""
  success "${BOLD}APLICAÇÃO ONLINE!${NC}"
  echo ""
  pm2 show same-web 2>/dev/null | grep -E "status|uptime|memory" || true
  echo ""

  echo ""
  echo -e "${GREEN}${BOLD}╔═══════════════════════════════════════════════════╗${NC}"
  echo -e "${GREEN}${BOLD}║    ✅ SETUP CONCLUÍDO COM SUCESSO!                ║${NC}"
  echo -e "${GREEN}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
  echo ""
  echo -e "  ${CYAN}URL:${NC}      http://localhost:${PORT}"
  if [ "$BIND_HOST" = "127.0.0.1" ] || [ "$BIND_HOST" = "localhost" ]; then
    echo -e "  ${CYAN}Modo:${NC}     ${YELLOW}${BOLD}APENAS ESTA MÁQUINA${NC} (BIND_HOST=${BIND_HOST})"
    echo -e "  ${CYAN}Rede:${NC}     desligada — outros computadores não acessam a porta ${PORT}"
  else
    echo -e "  ${CYAN}Modo:${NC}     ${GREEN}${BOLD}ACESSÍVEL NA REDE${NC} (BIND_HOST=${BIND_HOST})"
  fi
  echo -e "  ${CYAN}API:${NC}      http://localhost:8081 (backend SAME API)"
  echo ""
  hint "Trocar: BIND_HOST=0.0.0.0 (rede) ou 127.0.0.1 (local) no .env + pm2 restart ecosystem.config.js"
  echo ""
  echo -e "  ${BOLD}Comandos:${NC}"
  echo "    pm2 status            → Status"
  echo "    pm2 logs same-web     → Logs"
  echo "    scripts/update.sh     → Atualizar"
  echo ""
else
  echo ""
  error "APLICAÇÃO NÃO INICIOU"
  hint "Verifique os logs: pm2 logs same-web"
  hint "Verifique: pm2 status"
fi

echo ""
