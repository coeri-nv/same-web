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
      args: ['start'],
      autorestart: true,
      // ── Diretório de trabalho ─────────────────────────────────────
      cwd: __dirname,
      // ── Metadados ──────────────────────────────────────────────────
      description:
        'SAME Web - Interface Next.js do Sistema de Acompanhamento e Monitoramento Estudantil',

      // ── Ambiente ───────────────────────────────────────────────────
      env: {
        NODE_ENV: 'production',
        HOSTNAME: '0.0.0.0',
        PORT: '8080',
      },
      env_development: {
        NODE_ENV: 'development',
        HOSTNAME: '0.0.0.0',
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
      max_memory_restart: '500M',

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
