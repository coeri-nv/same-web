/**
 * PM2 Ecosystem Configuration — SAME Web
 *
 * Uso:
 *   pm2 start ecosystem.config.js          # Iniciar em produção
 *   pm2 start ecosystem.config.js --env development  # Modo dev
 *   pm2 restart ecosystem.config.js        # Reiniciar
 *   pm2 stop ecosystem.config.js           # Parar
 *   pm2 delete ecosystem.config.js         # Remover do PM2
 *   pm2 logs same-web                      # Ver logs
 *   pm2 status                             # Ver status
 */

const fs = require('node:fs')
const path = require('node:path')

// ── Interface de escuta (só esta máquina ou rede) ───────────────────────────
// O PM2 avalia esta config ANTES de o processo existir, então o `.env` precisa
// ser lido aqui para decidir em qual interface o `next start` escuta:
//   EXPOSE_NETWORK=true  → acessível por outros computadores da rede
//   EXPOSE_NETWORK=false → acessível apenas nesta máquina (localhost)
// Sem a variável (ou sem .env), mantém o comportamento padrão: exposto.
const EXPOSE_NETWORK_PADRAO = 'true'

function lerExposeNetwork() {
  // Variável já exportada no shell vence o .env (permite teste pontual)
  if (process.env.EXPOSE_NETWORK) return process.env.EXPOSE_NETWORK

  try {
    const linha = fs
      .readFileSync(path.join(__dirname, '.env'), 'utf8')
      .split(/\r?\n/)
      .find((item) => /^\s*EXPOSE_NETWORK\s*=/.test(item))

    if (!linha) return EXPOSE_NETWORK_PADRAO

    const valor = linha
      .slice(linha.indexOf('=') + 1)
      .trim()
      .replace(/^["']+|["']+$/g, '')
      .toLowerCase()

    return valor || EXPOSE_NETWORK_PADRAO
  } catch {
    return EXPOSE_NETWORK_PADRAO
  }
}

// Só 'false' restringe; qualquer outro valor mantém o padrão exposto.
const expoeNaRede = lerExposeNetwork() !== 'false'
const HOST_ESCUTA = expoeNaRede ? '0.0.0.0' : '127.0.0.1'

// Flags do `next start`. A porta é fixa; a interface só é passada quando o bind
// é restrito:
//   sem -H            → Next escuta em todas as interfaces (0.0.0.0 + [::]) e
//                       loga o IP real: "Network: http://192.168.x.x:8080"
//   -H 0.0.0.0        → mesmo alcance, mas o log mostra "Network: http://0.0.0.0"
//   -H 127.0.0.1      → escuta só nesta máquina (localhost e 127.0.0.1)
const argsStart = ['start', '-p', '8080']
if (!expoeNaRede) {
  argsStart.push('-H', HOST_ESCUTA)
}

module.exports = {
  apps: [
    {
      // Porta FIXA via flag CLI (-p): o `next start -p 8080` sobrescreve
      // qualquer PORT de .env ou variável de ambiente do shell — o frontend
      // SEMPRE roda na 8080 em produção. O bind vem do EXPOSE_NETWORK do .env:
      // true (rede, sem -H para o log mostrar o IP real) ou false (127.0.0.1).
      args: argsStart,
      autorestart: true,
      // ── Diretório de trabalho ─────────────────────────────────────
      cwd: __dirname,
      // ── Metadados ──────────────────────────────────────────────────
      description:
        'SAME Web - Interface Next.js do Sistema de Acompanhamento e Monitoramento Estudantil',

      // ── Ambiente ───────────────────────────────────────────────────
      // PORT/HOSTNAME repetidos aqui por segurança, mas a flag CLI (-p) acima
      // é a fonte de verdade — independe de variáveis de ambiente. HOSTNAME
      // acompanha o modo de escuta para o processo ver a mesma interface.
      // BACKEND_API_URL injetada em produção: o Next.js NÃO sobrescreve vars
      // já definidas no process.env, então esta injeção vence o .env único
      // (que mantém a porta 3001 de desenvolvimento).
      // Para apontar para OUTRA hospedagem, troque o valor abaixo — o guard
      // só bloqueia a URL de dev (http://localhost:3001).
      env: {
        BACKEND_API_URL: 'http://localhost:8081',
        HOSTNAME: HOST_ESCUTA,
        NODE_ENV: 'production',
        PORT: '8080',
      },
      env_development: {
        HOSTNAME: HOST_ESCUTA,
        NODE_ENV: 'development',
        PORT: '3000',
      },

      // ── Logs ───────────────────────────────────────────────────────
      error_file: 'logs/err.log',

      // ── Modo de execução ───────────────────────────────────────────
      exec_mode: 'fork', // Next.js é single-thread; fork é o ideal
      instances: 1,

      interpreter: 'node',
      kill_timeout: 5000,
      // ── Timeouts ───────────────────────────────────────────────────
      listen_timeout: 15000,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      log_file: 'logs/combined.log',
      // ── Memory / Restart ───────────────────────────────────────────
      // 4G: o Next.js recebe uploads de até 256MB, parseia o XLSX no servidor
      // (server actions, exceljs) e reenvia o arquivo ao backend — pico
      // estimado de 450-550MB para 60-70k linhas; 4G dá folga para planilhas
      // maiores sem sacrificar a detecção de vazamentos.
      max_memory_restart: '4G',

      max_restarts: 10,
      merge_logs: true,
      // ── Identificação ──────────────────────────────────────────────
      name: 'same-web',
      out_file: 'logs/out.log',
      pid_file: 'logs/pid/app.pid',
      restart_delay: 5000,

      // Aponta direto para o entrypoint JS do Next.js, evitando
      // problemas com symlinks do .bin/ que variam entre SO
      script: 'node_modules/next/dist/bin/next',
      shutdown_with_message: true,

      watch: false,
    },
  ],
}
