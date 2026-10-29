#!/usr/bin/env bash
#
# ==============================================================================
# 🔄 Script de Atualização — SAME Web (Linux / macOS / WSL)
# ==============================================================================
# Uso:    chmod +x scripts/update.sh && ./scripts/update.sh
# Motor:  Next.js + pnpm + Node.js + PM2
#
# Automatiza o fluxo completo de atualização em produção:
#   git pull → pnpm install → next build → PM2 restart
#
# Pré-requisitos: Git, Node.js, pnpm e PM2 instalados (execute pm2-setup primeiro)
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
║    🔄  SAME Web — Atualização de Produção         ║
║    ${CYAN}git + deps + build + restart${NC}${BOLD}                    ║
╚═══════════════════════════════════════════════════╝${NC}
"

# ── Verificar se estamos dentro do repositório ───────────────────────────────
if ! git rev-parse --git-dir &>/dev/null; then
  error "Não é um repositório Git"
  hint "Execute este script dentro do diretório same-web"
  exit 1
fi
success "Repositório Git encontrado"

# ==============================================================================
# FASE 1 — Verificação de Ferramentas
# ==============================================================================
header "FASE 1/5 — Verificando Ferramentas"

ALL_OK=true

# Git
if command -v git &>/dev/null; then
  GIT_VER=$(git --version | head -1)
  success "Git: ${GIT_VER}"
else
  error "Git: NÃO ENCONTRADO"
  hint "Instale: https://git-scm.com/downloads"
  ALL_OK=false
fi

# Node.js
if command -v node &>/dev/null; then
  NODE_VER=$(node --version)
  success "Node.js: ${NODE_VER}"
else
  error "Node.js: NÃO ENCONTRADO"
  hint "Instale: https://nodejs.org/"
  ALL_OK=false
fi

# pnpm
if command -v pnpm &>/dev/null; then
  PNPM_VER=$(pnpm --version)
  success "pnpm: ${PNPM_VER}"
else
  error "pnpm: NÃO ENCONTRADO"
  hint "Instale: npm install -g pnpm"
  ALL_OK=false
fi

# PM2
if command -v pm2 &>/dev/null; then
  PM2_VER=$(pm2 --version 2>/dev/null | tail -1)
  success "PM2: ${PM2_VER}"
else
  error "PM2: NÃO ENCONTRADO"
  hint "Execute primeiro: ./scripts/pm2-setup.sh"
  ALL_OK=false
fi

echo ""

if [ "$ALL_OK" = false ]; then
  error "Ferramentas ausentes. Instale-as primeiro."
  hint "Execute: ./scripts/pm2-setup.sh"
  exit 1
fi

success "Todas as ferramentas estão prontas!"
echo ""

# ==============================================================================
# FASE 2 — Git Pull
# ==============================================================================
header "FASE 2/5 — Atualizando Código"

# Verificar mudanças não commitadas
if ! git diff --quiet 2>/dev/null; then
  warn "Há mudanças não commitadas no repositório"
  warn "Faça commit ou stash antes de continuar"
  echo ""
  hint "git status"
  hint "git add . && git commit -m 'wip'"
  hint "ou: git stash"
  echo ""
  exit 1
fi

BRANCH=$(git rev-parse --abbrev-ref HEAD)
info "Branch atual: ${BOLD}${BRANCH}${NC}"

info "git pull..."
echo ""
git pull || {
  echo ""
  error "Falha ao atualizar código"
  hint "Verifique conflitos de merge: git status"
  exit 1
}
echo ""
success "Código atualizado (branch: ${BRANCH})"

# Mostrar últimas alterações
info "Últimos commits:"
git log --oneline -3 2>/dev/null || true
echo ""

# ==============================================================================
# FASE 3 — Verificação do .env
# ==============================================================================
header "FASE 3/5 — Verificando Ambiente"

if [ ! -f .env ]; then
  error ".env NÃO ENCONTRADO"
  hint "Execute: ./scripts/pm2-setup.sh"
  exit 1
fi
success ".env encontrado"

if ! grep -q "BACKEND_API_URL" .env 2>/dev/null; then
  error "BACKEND_API_URL não configurada"
  hint "Adicione no .env: BACKEND_API_URL=http://localhost:8081"
  exit 1
fi
success "BACKEND_API_URL configurada"

# Modo de escuta em produção (EXPOSE_NETWORK no .env, lido pelo ecosystem.config.js)
EXPOSE_NETWORK=$(grep -E '^EXPOSE_NETWORK=' .env 2>/dev/null | tail -1 | cut -d= -f2- | sed -E "s/^[\"']+//; s/[\"']+$//" | tr -d '\r' | xargs || true)
EXPOSE_NETWORK="${EXPOSE_NETWORK:-true}"
if [ "$EXPOSE_NETWORK" = "false" ]; then
  EXPOSE_MODO="apenas esta máquina"
else
  EXPOSE_MODO="acessível na rede"
fi
success "EXPOSE_NETWORK=${EXPOSE_NETWORK} (${EXPOSE_MODO})"

# 🛡️ Bloqueio: porta 3001 = desenvolvimento do backend (produção usa 8081)
if ! bash scripts/guard-backend-url.sh; then
  error "Deploy bloqueado — corrija a BACKEND_API_URL no .env"
  exit 1
fi

# ==============================================================================
# FASE 4 — Dependências + Build + Restart
# ==============================================================================
header "FASE 4/5 — Instalando Dependências"

info "pnpm install..."
pnpm install || {
  error "Falha ao instalar dependências"
  exit 1
}
success "Dependências atualizadas"

echo "---"
header "FASE 4b/5 — Compilando Build de Produção"

info "pnpm build (next build)..."
echo ""
pnpm build || {
  error "Falha no build de produção"
  hint "Verifique erros de compilação acima"
  exit 1
}
echo ""
success "Build concluído (.next/)"

echo "---"
header "FASE 4c/5 — Reiniciando no PM2"

info "Reiniciando..."
echo ""

if pm2 show same-web &>/dev/null; then
  pm2 restart ecosystem.config.js || {
    error "Falha ao reiniciar no PM2"
    exit 1
  }
  success "Aplicação reiniciada no PM2"
else
  warn "Aplicação não estava rodando no PM2"
  info "Iniciando..."
  pm2 start ecosystem.config.js
  pm2 save &>/dev/null
  success "Aplicação iniciada no PM2"
fi

# ==============================================================================
# FASE 5 — Verificação de Saúde
# ==============================================================================
header "FASE 5/5 — Verificando Saúde"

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
  echo -e "${GREEN}${BOLD}║    ✅ ATUALIZAÇÃO CONCLUÍDA!                      ║${NC}"
  echo -e "${GREEN}${BOLD}╚═══════════════════════════════════════════════════╝${NC}"
  echo ""
  echo -e "  ${CYAN}Modo:${NC}     EXPOSE_NETWORK=${EXPOSE_NETWORK} (${EXPOSE_MODO})"
  echo ""
else
  echo ""
  error "APLICAÇÃO NÃO INICIOU"
  hint "Verifique: pm2 logs same-web"
  hint "Verifique: pm2 status"
fi

echo ""
