/**
 * Interruptor de autenticação por variável de ambiente.
 *
 * `NEXT_PUBLIC_DISABLE_AUTH=true` desliga a autenticação no frontend:
 *  - `src/proxy.ts` deixa de redirecionar rotas protegidas para `/login`
 *    (e manda `/login` para `/`);
 *  - `src/lib/api-server.ts` deixa de redirecionar para `/login` em 401;
 *  - o header esconde o menu do usuário e sinaliza o modo;
 *  - `src/proxy.ts` redireciona rotas que dependem de identidade (`/perfil`)
 *    para o dashboard;
 *  - a criação de convites (que exige saber quem convidou) fica oculta em
 *    `/usuarios`.
 *
 * O prefixo `NEXT_PUBLIC_` é obrigatório: o valor precisa ser lido no
 * middleware (edge), no servidor e no navegador. O Next o embute no bundle
 * em tempo de build — mudar a variável exige reconstruir (`pnpm build`).
 *
 * ⚠️ Use apenas em ambientes controlados (demo/dev). Em produção mantenha
 * ausente ou `false`. Para o sistema funcionar de ponta a ponta, o backend
 * (`same-api`) precisa da variável equivalente `DISABLE_AUTH=true`.
 *
 * É uma função (e não uma constante) para que o valor seja lido a cada
 * chamada — facilita testar os dois modos na mesma suíte.
 */
export function isAuthDisabled(): boolean {
  return process.env.NEXT_PUBLIC_DISABLE_AUTH === 'true'
}
