/**
 * Limite de tamanho dos arquivos `.xlsx` aceitos na importação.
 *
 * Espelha o `MAX_FILE_SIZE_MB` do backend (`same-api/.env`), que valida o
 * mesmo limite no servidor: aqui o valor serve para bloquear o arquivo no
 * navegador antes de enviá-lo.
 *
 * O prefixo `NEXT_PUBLIC_` é obrigatório porque as telas de importação são
 * componentes client (`'use client'`), e o Next só expõe ao bundle as
 * variáveis com esse prefixo. Como o valor é embutido em tempo de build,
 * mudá-lo exige reconstruir (`pnpm build`); em `next dev` basta reiniciar.
 *
 * Atenção: o `.env.example` traz 50 MB — o mesmo padrão do backend. Ao
 * aumentar além de ~55 MB, ajuste também `experimental.serverActions.bodySizeLimit`
 * e `experimental.proxyClientMaxBodySize` em `next.config.ts` (hoje 60 MB), que
 * cortam o corpo do upload antes de ele chegar à Server Action.
 */

const DEFAULT_MAX_FILE_SIZE_MB = 50

function parseMaxFileSizeMb(): number {
  const raw = process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB

  if (!raw) return DEFAULT_MAX_FILE_SIZE_MB

  const parsed = Number(raw)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    console.warn(
      `[upload-config] NEXT_PUBLIC_MAX_FILE_SIZE_MB inválido (${raw}); usando ${DEFAULT_MAX_FILE_SIZE_MB} MB.`,
    )
    return DEFAULT_MAX_FILE_SIZE_MB
  }

  return Math.floor(parsed)
}

/** Limite em MB, para mensagens e comparação com o backend. */
export const MAX_FILE_SIZE_MB = parseMaxFileSizeMb()

/** Mesmo limite em bytes, para comparar com `File.size`. */
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
