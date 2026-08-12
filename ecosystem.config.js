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

module.exports = {
  apps: [
    {
      // Porta FIXA via flag CLI (-p): o `next start -p 8080` sobrescreve
      // qualquer PORT de .env ou variável de ambiente do shell — o frontend
      // SEMPRE roda na 8080 em produção.
      args: ['start', '-p', '8080', '-H', '0.0.0.0'],
      autorestart: true,
      // ── Diretório de trabalho ─────────────────────────────────────
      cwd: __dirname,
      // ── Metadados ──────────────────────────────────────────────────
      description:
        'SAME Web - Interface Next.js do Sistema de Acompanhamento e Monitoramento Estudantil',

      // ── Ambiente ───────────────────────────────────────────────────
      // PORT/HOSTNAME repetidos aqui por segurança, mas a flag CLI (-p) acima
      // é a fonte de verdade — independe de variáveis de ambiente.
      // BACKEND_API_URL injetada em produção: o Next.js NÃO sobrescreve vars
      // já definidas no process.env, então esta injeção vence o .env único
      // (que mantém a porta 3001 de desenvolvimento).
      // Para apontar para OUTRA hospedagem, troque o valor abaixo — o guard
      // só bloqueia a URL de dev (http://localhost:3001).
      env: {
        BACKEND_API_URL: 'http://localhost:8081',
        HOSTNAME: '0.0.0.0',
        NODE_ENV: 'production',
        PORT: '8080',
      },
      env_development: {
        HOSTNAME: '0.0.0.0',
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
      // 2G: o Next.js recebe uploads de até 60MB, parseia o XLSX no servidor
      // (server actions, exceljs) e reenvia o arquivo ao backend — pico
      // estimado de 450-550MB para 60-70k linhas; 2G dá folga na máquina de
      // 8GB sem sacrificar a detecção de vazamentos.
      max_memory_restart: '2G',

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
