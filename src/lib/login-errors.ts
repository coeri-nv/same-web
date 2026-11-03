/**
 * Conversão de erros do login (Better Auth) em mensagens amigáveis em pt-BR.
 *
 * O Better Auth costuma retornar `code` (ex.: INVALID_EMAIL_OR_PASSWORD), mas
 * há cenários sem código que precisam de tratamento específico:
 *  - 429 (rate limit): o corpo do Better Auth é `{ message }` sem `code` —
 *    o rate limiter custom do backend responde `{ error: { code } }` aninhado;
 *  - erro de rede (fetch lança exceção, sem `catchAllError` no client);
 *  - backend fora do ar: o proxy (src/app/api/auth/[...all]) responde 503
 *    com código `BACKEND_UNAVAILABLE`.
 */

export const LOGIN_NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'

export const LOGIN_RATE_LIMIT_MESSAGE =
  'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.'

export const LOGIN_INVALID_ORIGIN_MESSAGE =
  'Origem não autorizada pelo servidor. Verifique se o endereço usado para acessar o sistema é o correto; se for, contate o administrador.'

/** Mensagens amigáveis para códigos de erro comuns do Better Auth */
const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  BACKEND_UNAVAILABLE: LOGIN_NETWORK_ERROR_MESSAGE,
  EMAIL_NOT_VERIFIED: 'E-mail ainda não verificado.',
  INVALID_EMAIL: 'Informe um e-mail válido.',
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
  INVALID_ORIGIN: LOGIN_INVALID_ORIGIN_MESSAGE,
  PASSWORD_TOO_LONG: 'A senha deve ter no máximo 128 caracteres.',
  PASSWORD_TOO_SHORT: 'A senha deve ter pelo menos 8 caracteres.',
  RATE_LIMIT_EXCEEDED: LOGIN_RATE_LIMIT_MESSAGE,
  USER_SUSPENDED: 'Este usuário está suspenso. Contate o administrador.',
}

export interface LoginError {
  code?: string
  /** Corpo aninhado — formato do rate limiter custom do backend */
  error?: {
    code?: string
    message?: string
  }
  message?: string
  status?: number
}

/**
 * Converte o erro retornado pelo `authClient.signIn.email` em uma mensagem
 * amigável em pt-BR.
 *
 * Ordem de prioridade:
 *  1. status 0 → erro de rede;
 *  2. status 429 → rate limit (com ou sem código);
 *  3. código conhecido (direto ou aninhado) → mensagem mapeada;
 *  4. mensagem crua do servidor;
 *  5. fallback genérico.
 */
export function getLoginErrorMessage(error: LoginError | null | undefined): string {
  if (!error) return 'Falha no login. Tente novamente.'

  const nestedCode = error.error?.code
  const code = error.code ?? nestedCode

  if (error.status === 0) return LOGIN_NETWORK_ERROR_MESSAGE
  if (error.status === 429) return LOGIN_RATE_LIMIT_MESSAGE
  if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code]

  const rawMessage = error.error?.message ?? error.message
  return rawMessage || 'Falha no login. Tente novamente.'
}
