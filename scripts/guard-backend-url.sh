#!/usr/bin/env bash
#
# ==============================================================================
# 🛡️ Guard — BACKEND_API_URL (produção)
# ==============================================================================
# Bloqueia o deploy de produção do frontend SOMENTE quando a URL EFETIVA da API
# for a URL de DESENVOLVIMENTO do backend (http://localhost:3001). Nesse caso,
# avisa que o fallback padrão de produção é http://localhost:8081.
#
# Qualquer OUTRA URL é aceita livremente — o backend pode estar em outra porta,
# outro host ou em uma hospedagem externa (basta configurar a URL real).
#
# Fonte de verdade em produção: o `ecosystem.config.js` injeta a
# BACKEND_API_URL (o Next.js NÃO sobrescreve vars já definidas no process.env,
# então a injeção do PM2 vence qualquer .env). Só usa o .env como fallback se
# o ecosystem não definir a variável — assim um .env único com a porta de dev
# (3001) é permitido, pois a produção efetiva continua na 8081.
#
# Usado por: scripts/pm2-setup.sh, scripts/update.sh e package.json (pm2:start)
# Exit code: 0 = ok para produção · 1 = bloqueado
# ==============================================================================

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

EFFECTIVE_URL=""

# 1) URL injetada pelo PM2 em produção (fonte de verdade)
#    Casa apenas a ATRIBUIÇÃO (env: { BACKEND_API_URL: '...' }), ignorando
#    comentários que citem a variável.
if [ -f ecosystem.config.js ]; then
  EFFECTIVE_URL=$(grep -oE "BACKEND_API_URL: *['\"][^'\"]*['\"]" ecosystem.config.js 2>/dev/null \
    | head -1 \
    | grep -oE "https?://[^'\"]*" \
    | head -1 || true)
fi

# 2) Fallback: .env / .env.production
if [ -z "$EFFECTIVE_URL" ]; then
  for ENV_FILE in .env.production .env; do
    [ -f "$ENV_FILE" ] || continue
    URL=$(grep "^BACKEND_API_URL=" "$ENV_FILE" 2>/dev/null | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" | xargs)
    if [ -n "$URL" ]; then
      EFFECTIVE_URL="$URL"
      break
    fi
  done
fi

if [ -z "$EFFECTIVE_URL" ]; then
  echo "[guard] ✗ BACKEND_API_URL não configurada (ecosystem.config.js nem .env)" >&2
  echo "[guard]   Adicione em ecosystem.config.js (env) ou .env: BACKEND_API_URL=http://localhost:8081" >&2
  exit 1
fi

# Bloqueio SOMENTE da URL de desenvolvimento do backend (localhost:3001).
# O padrão evita falsos positivos: :30010 não bloqueia, e um backend em outra
# hospedagem na porta 3001 também passa — a regra é sobre o HOST local.
if echo "$EFFECTIVE_URL" | grep -qE 'https?://(localhost|127\.0\.0\.1):3001([^0-9]|$)'; then
  echo "[guard] ✗ BACKEND_API_URL efetiva é a URL de DESENVOLVIMENTO: ${EFFECTIVE_URL}" >&2
  echo "[guard]   Fallback padrão de produção: BACKEND_API_URL=http://localhost:8081" >&2
  echo "[guard]   Ou aponte para o backend real (outra hospedagem), ex.: BACKEND_API_URL=https://api.suaempresa.com" >&2
  echo "[guard]   Corrija em ecosystem.config.js (env.BACKEND_API_URL) ou no .env" >&2
  exit 1
fi

echo "[guard] ✓ BACKEND_API_URL de produção ok: ${EFFECTIVE_URL}"
exit 0
