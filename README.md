<div align="center">

# 🖥️ SAME WEB

**Sistema de Acompanhamento e Monitoramento Estudantil**

[![Next.js](https://img.shields.io/badge/Next.js-16-%23000000?logo=nextdotjs&style=for-the-badge)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-%2361DAFB?logo=react&style=for-the-badge)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-%233178C6?logo=typescript&style=for-the-badge)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-%2306B6D4?logo=tailwindcss&style=for-the-badge)](https://tailwindcss.com)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-4-%23000000?style=for-the-badge)](https://ui.shadcn.com)
[![Vitest](https://img.shields.io/badge/Vitest-4-%236E9F18?logo=vitest&style=for-the-badge)](https://vitest.dev)
[![PM2](https://img.shields.io/badge/PM2-7-%232B037A?logo=pm2&style=for-the-badge)](https://pm2.io)

<hr />

**Uma interface web moderna para gestão acadêmica** — construída com Next.js 16 (App Router), React 19, TypeScript strict e Tailwind CSS, consumindo a API [SAME API](https://github.com/cerelnv/same-api). Dashboard completo de **estudantes, cursos, matrículas, frequências, estágios** e calendários acadêmicos, com importação e exportação de planilhas XLSX, filtros em cascata e relatórios de integralização e risco de prazo.

</div>

---

## ✨ Funcionalidades

<details open>
<summary><strong>📋 Páginas e Módulos</strong></summary>
<br />

| Página                         | Descrição                                                                          | Rota                            |
| :----------------------------- | :--------------------------------------------------------------------------------- | :------------------------------ |
| **📊 Dashboard**               | Indicadores gerais, cards de estatísticas e gráficos                               | `/dashboard`                    |
| **👤 Estudantes**              | Listagem, perfil com integralização, situação e histórico                          | `/estudantes` `/estudantes/:id` |
| **📚 Cursos**                  | Cadastro de cursos com prazos de integralização                                    | `/cursos`                       |
| **📊 Frequências**             | Análises com filtros em cascata, ranking, classes, professores e UC                | `/frequencias`                  |
| **🎓 Estágios**                | Análises de relatórios de estágio: geral, cursos, prazos, orientadores e convênios | `/estagios`                     |
| **📅 Calendários**             | Períodos letivos com datas de início/fim por semestre                              | `/calendarios`                  |
| **📥 Importações**             | Importação em lote de matrículas, frequências e estágios via `.xlsx` com progresso | `/importacoes`                  |
| **🎓 Concluintes**             | Acompanhamento de estudantes concluintes                                           | `/concluintes`                  |
| **⏱️ Tempo de Integralização** | Distribuição do tempo de integralização dos cursos                                 | `/tempo-integralizacao`         |
| **⚠️ Risco de Prazo**          | Estudantes em risco de estourar o prazo de integralização                          | `/risco-de-prazo`               |
| **🔒 Trancamentos**            | Controle de trancamentos e suspensões                                              | `/trancamentos`                 |
| **👤 Perfil**                  | Dados da conta, troca de senha e sessões                                           | `/perfil`                       |
| **👥 Usuários**                | Gestão de acessos ao sistema: usuários e convites                                  | `/usuarios`                     |
| **🔧 Manutenção**              | Utilitários de limpeza: deletar cursos/calendários/estudantes em massa             | `/manutencao`                   |

</details>

---

## 🚀 Stack Tecnológica

<div align="center">

| Camada                     | Tecnologia                                                                                            | Propósito                                                      |
| :------------------------- | :---------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| ⚡ **Framework**           | [Next.js](https://nextjs.org) 16 — App Router                                                         | SSR, Server Actions e roteamento de arquivos                   |
| 🖥️ **UI**                  | [React](https://react.dev) 19                                                                         | Biblioteca de interface                                        |
| 📘 **Linguagem**           | [TypeScript](https://www.typescriptlang.org) — Strict mode                                            | Tipagem estática rigorosa                                      |
| 🎨 **Estilo**              | [Tailwind CSS](https://tailwindcss.com) 4 + [shadcn/ui](https://ui.shadcn.com)                        | Design system com componentes acessíveis                       |
| 📊 **Gráficos**            | [Recharts](https://recharts.org)                                                                      | Gráficos e visualizações de dados                              |
| 📋 **Planilhas**           | [ExcelJS](https://github.com/exceljs/exceljs) + [file-saver](https://github.com/eligrey/FileSaver.js) | Leitura, geração e exportação de arquivos `.xlsx`              |
| 🗄️ **Estado**              | [Zustand](https://zustand-demo.pmnd.rs) + [nuqs](https://nuqs.47ng.com)                               | Estado global e estado de URL (filtros compartilháveis)        |
| 🧪 **Testes**              | [Vitest](https://vitest.dev) 4 + [Testing Library](https://testing-library.com)                       | Testes unitários com cobertura                                 |
| ✅ **Qualidade**           | [ESLint](https://eslint.org) + [Prettier](https://prettier.io)                                        | Código consistente e sem erros                                 |
| 🔄 **Gestão de Processos** | [PM2](https://pm2.io) 7                                                                               | Gerenciamento de processos em produção com auto-restart e logs |

</div>

---

## 🏗️ Arquitetura do Projeto

```plaintext
same-web/
├── src/
│   ├── app/               # Páginas (App Router)
│   │   ├── (app)/         #   Rotas principais (dashboard, estudantes, cursos, ...)
│   │   ├── layout.tsx     #   Layout raiz
│   │   ├── globals.css    #   Estilos globais (Tailwind)
│   │   └── ...
│   ├── components/        # Componentes reutilizáveis
│   │   ├── ui/            #   shadcn/ui (button, dialog, table, badge, ...)
│   │   ├── charts/        #   Gráficos (Recharts)
│   │   └── layout/        #   Sidebar, header, app-layout
│   ├── hooks/             # Hooks customizados (API, filtros cascata, export, import)
│   ├── lib/               # Server actions, clientes de API, utilitários e export XLSX
│   ├── stores/            # Estado global (Zustand)
│   ├── types/             # Tipos TypeScript
│   └── config/            # Rotas e endpoints da API
├── scripts/               # Scripts auxiliares
│   ├── guard-backend-url.sh    # Bloqueia deploy se a API apontar para dev (3001)
│   ├── pm2-setup.sh            # Deploy completo: verifica ferramentas, .env, build e start
│   ├── update.sh               # Atualização: git pull, deps, build e restart
│   └── uninstall.sh            # Remove app do PM2 e limpa artefatos de produção
├── ecosystem.config.js    # Configuração do PM2 para produção (porta 8080 fixa)
├── next.config.ts         # Configuração do Next.js
├── components.json        # Configuração do shadcn/ui
└── package.json           # Dependências e scripts
```

### 📁 Estrutura de uma Página

Cada rota segue o padrão server/client components do App Router:

```plaintext
app/(app)/estudantes/
├── page.tsx                    # Server component (rota + busca inicial de dados)
├── students-content.tsx        # Client component (conteúdo interativo)
├── loading.tsx                 # Skeleton de carregamento
├── [id]/                       # Rota dinâmica (perfil do estudante)
│   ├── page.tsx
│   └── student-profile-content.tsx
└── ...
```

---

## 🧭 Rotas da Aplicação

| Rota                            | Descrição                                        |
| :------------------------------ | :----------------------------------------------- |
| `/dashboard`                    | Indicadores e estatísticas gerais                |
| `/estudantes` `/estudantes/:id` | Lista e perfil de estudantes                     |
| `/cursos`                       | Gestão de cursos                                 |
| `/frequencias`                  | Análises de frequências                          |
| `/estagios`                     | Análises de relatórios de estágio                |
| `/calendarios`                  | Calendário acadêmico                             |
| `/importacoes`                  | Importação de matrículas, frequências e estágios |
| `/concluintes`                  | Estudantes concluintes                           |
| `/tempo-integralizacao`         | Distribuição de tempo de integralização          |
| `/risco-de-prazo`               | Estudantes em risco de prazo                     |
| `/trancamentos`                 | Trancamentos e suspensões                        |
| `/perfil`                       | Perfil do usuário logado                         |
| `/usuarios`                     | Usuários e convites                              |
| `/manutencao`                   | Utilitários de manutenção                        |

---

## 🏁 Primeiros Passos

### Pré-requisitos

- [Node.js](https://nodejs.org) ≥ 20.9.0
- [pnpm](https://pnpm.io) (gerenciador de pacotes)
- [SAME API](https://github.com/cerelnv/same-api) rodando (backend em `http://localhost:3001` no dev)

### 1. Clone e instale

```bash
git clone https://github.com/cerelnv/same-web.git
cd same-web
pnpm install
```

### 2. Configure as variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações:

```env
# URL base da API do backend (sem barra no final)
BACKEND_API_URL=http://localhost:3001

# Modo de escuta em produção: true (rede) ou false (só esta máquina)
EXPOSE_NETWORK=true
```

#### 📋 Referência das variáveis

| Variável          | Obrigatória | Onde é lida           | Descrição                                                                                                                               |
| :---------------- | :---------- | :-------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| `BACKEND_API_URL` | ✅ Sim      | runtime               | URL base da API SAME. Dev: `http://localhost:3001` · Produção: `8081` via PM2 (ou a URL real, se o backend estiver em outra hospedagem) |
| `PORT`            | ❌ Não      | `next start`          | Porta do frontend (dev: `3000` · produção: `8080` via PM2)                                                                              |
| `NODE_ENV`        | ❌ Não      | build/runtime         | `development`, `production` ou `test`                                                                                                   |
| `HOSTNAME`        | ❌ Não      | `next start`          | Interface de escuta (produção: `0.0.0.0` na rede, `127.0.0.1` no modo local)                                                            |
| `EXPOSE_NETWORK`  | ❌ Não      | `ecosystem.config.js` | `true` (padrão) expõe o frontend na rede; `false` o mantém acessível só nesta máquina (`-H 127.0.0.1` no `next start`)                  |

> 💡 **Dica:** a única variável usada pelo código é `BACKEND_API_URL` (e `NODE_ENV`). `PORT`/`HOSTNAME` são lidas pelo próprio Next.js. Em produção o PM2 injeta todas elas — **não** defina `BACKEND_API_URL` como variável de ambiente global do sistema.

### 3. Inicie o servidor

```bash
# Modo desenvolvimento (com hot reload)
pnpm dev

# Modo produção (comando único)
pnpm build && pnpm start -p 8080
```

> 💡 A variável `EXPOSE_NETWORK` só é aplicada pelo PM2 (via `ecosystem.config.js`). Sem PM2, escute só nesta máquina com `pnpm start -p 8080 -H 127.0.0.1`.

Acesse: **<http://localhost:3000>** (dev) ou **<http://localhost:8080>** (produção)

### 4. Produção com PM2 (gerenciamento de processos)

Para ambientes de produção reais, utilize o **PM2** para manter a aplicação sempre online com restart automático, logs e monitoramento.

#### 🚀 Script automático de deploy (recomendado)

O **`pm2-setup`** é um script interativo que faz tudo em um comando:

```bash
bash scripts/pm2-setup.sh
```

**O que ele verifica:**

| Ferramenta         | Obrigatória | Se faltar                                    |
| :----------------- | :---------- | :------------------------------------------- |
| **Git**            | ✅          | Mostra link para download                    |
| **Node.js** ≥ 20.9 | ✅          | Mostra link para instalação                  |
| **pnpm**           | ✅          | Mostra link para instalação                  |
| **PM2** 7+         | ✅          | Instala automaticamente via npm              |
| **Backend API**    | ✅          | Bloqueia se `BACKEND_API_URL` apontar p/ dev |

**Validações adicionais:**

- Verifica se o `.env` existe com `BACKEND_API_URL` válida (guard bloqueia somente a URL de dev `http://localhost:3001`)
- Executa `pnpm install`, `pnpm build`
- Inicia no PM2 e salva o dump
- Mostra resumo com URLs e comandos úteis

#### Passo a passo manual — setup

```bash
# 1. Instale o PM2 globalmente (se não tiver)
npm install -g pm2

# 2. Faça o build de produção
pnpm build

# 3. Inicie no PM2 (porta 8080 fixa via ecosystem)
pnpm pm2:start

# 4. Salve a lista de processos para restart automático
pnpm pm2:save
```

---

## 🔄 PM2 — Gerenciamento de Processos

A aplicação inclui configuração pronta para o **PM2 7.0+**, com portas **fixas** e independentes de variáveis de ambiente:

| Recurso              | Configuração                                            |
| :------------------- | :------------------------------------------------------ |
| 🔄 Auto-restart      | Reinicia automaticamente se cair                        |
| 🚪 Porta fixa        | `8080` via flag CLI `next start -p 8080`                |
| 🌐 Interface         | Definida por `EXPOSE_NETWORK` no `.env` (padrão `true`) |
| 🔗 API backend       | `http://localhost:8081` injetada pelo PM2               |
| 🧠 Limite de memória | Reinicia se exceder **4 GB**                            |
| 📝 Logs rotacionados | `logs/err.log`, `logs/out.log`, `logs/combined.log`     |
| ⏱️ Timeout graceful  | Aguarda **15s** para conexão, **5s** para desligar      |
| 🔄 Tentativas        | Até **10 tentativas** com **5s** de intervalo           |

> 🛡️ **Guard de produção:** o script `guard-backend-url.sh` (executado em `pm2:start` e `pm2:restart`) **bloqueia o deploy apenas quando** `BACKEND_API_URL` for a URL de desenvolvimento (`http://localhost:3001`), avisando que o fallback de produção é `http://localhost:8081`. Qualquer **outra URL é aceita livremente** — se o backend estiver em outra hospedagem, basta configurar a URL real no `ecosystem.config.js` (`env.BACKEND_API_URL`).

### 🌐 Modo local ou rede

O modo de escuta do frontend vem de **`EXPOSE_NETWORK`** no `.env` — o `ecosystem.config.js` lê essa variável e aplica a flag `-H 127.0.0.1` no `next start` quando o modo é local:

| Valor   | Resultado                                                              |
| :------ | :--------------------------------------------------------------------- |
| `true`  | Acessível por outros computadores da rede (padrão quando ausente)      |
| `false` | Acessível apenas nesta máquina (`http://localhost:8080` e `127.0.0.1`) |

Para trocar: edite o `.env` e reinicie (`pnpm pm2:restart` ou `pm2 restart ecosystem.config.js`). Não precisa rebuildar. O backend (`same-api`) usa a mesma variável no `.env` dele.

### Comandos PM2

```bash
# Gerenciamento básico
pnpm pm2:start        # Guard + build + iniciar no PM2
pnpm pm2:stop         # Parar a aplicação
pnpm pm2:restart      # Guard + build + reiniciar
pnpm pm2:delete       # Remover do PM2
pnpm pm2:status       # Status dos processos

# Logs e monitoramento
pnpm pm2:logs         # Logs em tempo real
pnpm pm2:monit        # Monitoramento via terminal

# Persistência
pnpm pm2:save         # Salvar lista de processos
pnpm pm2:startup      # Configurar restart no boot

# Setup completo
bash scripts/pm2-setup.sh
```

### Fluxo de atualização em produção

#### 🔄 Script automático de atualização (recomendado)

O **`update`** automatiza o fluxo completo de atualização em produção:

```bash
bash scripts/update.sh

# Ou via npm:
pnpm pm2:update
```

**O que ele faz:**

| Etapa                           | Descrição                                                                    |
| :------------------------------ | :--------------------------------------------------------------------------- |
| 1. 🔧 **Verificar ferramentas** | Git, Node.js, pnpm e PM2 — mostra exatamente o que falta e como instalar     |
| 2. 📥 **git pull**              | Verifica mudanças não commitadas antes de prosseguir; mostra últimos commits |
| 3. 📝 **Verificar .env**        | Confirma que `.env` existe com `BACKEND_API_URL` + guard (bloqueia dev 3001) |
| 4. 📦 **pnpm install**          | Atualiza dependências                                                        |
| 5. 🏗️ **pnpm build**            | Compila produção (`next build`)                                              |
| 6. 🔄 **pm2 restart**           | Se estava rodando, reinicia; senão, inicia                                   |
| 7. 🩺 **Verificação de saúde**  | Aguarda app iniciar e confirma status `online`                               |

#### Passo a passo manual — atualização

```bash
# 1. Atualizar o código
git pull

# 2. Instalar novas dependências (se houver)
pnpm install

# 3. Build + restart (com guard)
pnpm pm2:restart
```

---

## 🧪 Testes

A aplicação usa **Vitest 4** com cobertura de código:

| Comando              | Descrição                  |
| :------------------- | :------------------------- |
| `pnpm test`          | Executa todos os testes    |
| `pnpm test:watch`    | Modo watch                 |
| `pnpm test:coverage` | Relatório de cobertura     |
| `pnpm check:ts`      | Typecheck (`tsc --noEmit`) |

---

## 🔧 Scripts Disponíveis

| Script               | Descrição                                             |
| :------------------- | :---------------------------------------------------- |
| `pnpm dev`           | 🚀 Inicia servidor em desenvolvimento com hot reload  |
| `pnpm build`         | 📦 Compila para produção                              |
| `pnpm start`         | 🏁 Executa em produção                                |
| `pnpm lint`          | 🔍 Verifica código com ESLint                         |
| `pnpm lint:fix`      | 🔧 Corrige problemas automaticamente                  |
| `pnpm format`        | ✨ Formata código com Prettier                        |
| `pnpm format:check`  | ✅ Verifica formatação                                |
| `pnpm check`         | 🏅 Verificação completa (TS + lint + format + testes) |
| `pnpm check:ts`      | 📘 Typecheck                                          |
| `pnpm test`          | 🧪 Executa todos os testes (Vitest)                   |
| `pnpm test:coverage` | 📊 Relatório de cobertura de testes                   |
| `pnpm clean`         | 🧹 Limpa `.next/` e `logs/`                           |
| `pnpm pm2:start`     | 📦 Guard + build + inicia no PM2                      |
| `pnpm pm2:stop`      | ⏹️ Para a aplicação no PM2                            |
| `pnpm pm2:restart`   | 🔄 Guard + build + reinicia no PM2                    |
| `pnpm pm2:delete`    | 🗑️ Remove a aplicação do PM2                          |
| `pnpm pm2:status`    | 📊 Status dos processos                               |
| `pnpm pm2:logs`      | 📋 Logs em tempo real                                 |
| `pnpm pm2:monit`     | 🖥️ Monitoramento interativo                           |
| `pnpm pm2:save`      | 💾 Salva lista de processos                           |
| `pnpm pm2:startup`   | 🚀 Configura restart automático ao ligar o servidor   |
| `pnpm pm2:update`    | 🔄 Atualização: git pull + deps + build + restart     |
| `pnpm pm2:uninstall` | 🗑️ Remove app do PM2, limpa logs, build e artefatos   |

---

## 🐞 Troubleshooting — Erros Comuns

| Erro                                   | Causa provável                                                                                                              | Solução                                                                                                                   |
| :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| **Erro de conexão ao importar**        | `BACKEND_API_URL` apontando para a porta errada (ex.: `8081` quando o backend dev está na `3001`)                           | Confira se a URL do `.env` (dev: `3001`) ou do `ecosystem.config.js` (produção: `8081`) bate com o backend que está no ar |
| **`[guard]` bloqueia o deploy**        | `BACKEND_API_URL` efetiva é `http://localhost:3001` (URL de desenvolvimento)                                                | Configure para `http://localhost:8081` (fallback) ou a URL real do backend                                                |
| **Upload excede o tempo limite**       | Importação de 60–70k linhas demora mais que o timeout do upload                                                             | Aumente o timeout no código ou importe arquivos menores                                                                   |
| **Porta 8080 já em uso**               | Outro processo escutando na porta (ex.: `EADDRINUSE` no log)                                                                | Verifique com `netstat -ano \| grep 8080` e libere a porta antes do `pm2 restart`                                         |
| **Backend não responde**               | Backend fora do ar ou URL incorreta                                                                                         | `curl http://localhost:8081/health` (produção) ou `curl http://localhost:3001/health` (dev)                               |
| **Importação de arquivo grande falha** | Arquivo acima do limite de upload (`MAX_FILE_SIZE_MB` no backend, `NEXT_PUBLIC_MAX_FILE_SIZE_MB` no frontend; padrão 50 MB) | Aumente as duas variáveis (backend máx. 200) e, acima de ~55 MB, os limites do Next em `next.config.ts`                   |

---

## ✅ Verificação de Qualidade

```bash
# Verificação completa (recomendado antes de commits)
pnpm check

# Ou execute individualmente:
pnpm check:ts                 # TypeScript type check
pnpm lint --max-warnings=0    # ESLint com zero warnings
pnpm format:check             # Prettier check
pnpm test                     # Vitest
```

---

## 🔒 Contribuição

Este é um projeto de **acesso restrito** — as contribuições são feitas exclusivamente por convite para colaboradores autorizados.

Se você foi convidado a contribuir:

1. Aceite o convite recebido
2. Clone o repositório: `git clone https://github.com/cerelnv/same-web.git`
3. Faça o checkout para a branch de desenvolvimento: `git checkout development`
4. Commit suas mudanças seguindo [Conventional Commits](https://www.conventionalcommits.org/)
5. Faça push dos commits para a branch de desenvolvimento

> 📝 Caso não tenha recebido um convite, mas tenha interesse no projeto, entre em contato com a equipe mantenedora.

---

<div align="center">

### 💙 Feito para gestão acadêmica

[⬆ Voltar ao topo](#-same-web)

</div>
