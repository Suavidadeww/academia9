# Arquitetura — ACADEMIA 9

Este documento descreve a arquitetura da plataforma ACADEMIA 9: visão do produto, stack oficial, organização de diretórios, contratos de domínio, variáveis de ambiente e identidade visual. Documentos relacionados: [SEGURANCA.md](SEGURANCA.md), [DEPLOY.md](DEPLOY.md) e [ROADMAP.md](ROADMAP.md).

## 1. Visão geral do produto

- ACADEMIA 9 é uma plataforma web pessoal (single user) de formação profissional com IA.
- O conteúdo é 100% escrito: sem vídeo e sem aulas ao vivo.
- Objetivo do dono do projeto: preparação para cargos de gerente, encarregado, supervisor, coordenador e líder de equipe.
- Funcionalidades previstas ao longo do roadmap:

  - gerar cursos completos com IA;
  - módulos e aulas organizados;
  - estudo por texto;
  - importar PDF, DOCX, TXT e Markdown;
  - atualizar, editar e excluir conteúdos;
  - progresso de estudos;
  - anotações;
  - exercícios e avaliações;
  - professor particular com IA;
  - simulador de entrevistas;
  - histórico de aprendizagem;
  - lixeira.

- Estado atual: Partes 1 a 5 de 12 concluídas (fundação, banco de dados, autenticação, cursos/biblioteca/importação e leitor/anotações). O plano completo está na ROADMAP.md.

## 2. Princípios arquiteturais

- A stack oficial foi definida pelo dono do projeto e é não negociável; qualquer troca de tecnologia exige decisão explícita dele.
- PROIBIDO: Vercel, Next.js e arquiteturas incompatíveis com a stack oficial.
- TypeScript em modo estrito no frontend e nas Cloudflare Pages Functions; o script de build falha se qualquer checagem de tipos falhar.
- O navegador não é fonte de verdade: validações de dados e todos os segredos ficam no servidor (Pages Functions) e no banco (Row Level Security).
- Separação rigorosa entre configuração pública (prefixo `VITE_`) e segredos (apenas na Cloudflare Pages, como Secrets).
- Mobile-first: a interface é projetada primeiro para telas pequenas (sidebar fixa no desktop, drawer no mobile).
- Conteúdo escrito é o produto central; IA é ferramenta de geração e tutoria, não mídia.

## 3. Stack técnica oficial

| Camada             | Tecnologia                                | Observações                                                                                     |
| ------------------ | ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Frontend           | React 19 + Vite 7                         | SPA empacotada pelo Vite e servida como arquivos estáticos                                       |
| Linguagem          | TypeScript (strict)                       | `tsconfig.json` para `src/` e `tsconfig.functions.json` para `functions/`                        |
| Estilos            | Tailwind CSS v4                           | Plugin `@tailwindcss/vite`; tema via diretiva `@theme` em `src/styles/global.css`                |
| Roteamento         | React Router v7 (library mode)            | Pacote único `react-router`, definido pelo dono                                                  |
| Backend serverless | Cloudflare Pages Functions                | Diretório `functions/`, TypeScript com `@cloudflare/workers-types`; endpoint atual `/api/health` |
| Banco de dados     | Supabase PostgreSQL                       | Schema em `supabase/migrations/` com RLS em todas as tabelas                                    |
| Autenticação       | Supabase Auth                             | Implementada na Parte 3 (e-mail/senha, sessão persistente)                                      |
| Storage            | Não usado nesta etapa                     | A Parte 4 extrai o texto dos arquivos no navegador; só o texto é persistido (decisão registrada na seção 6) |
| IA                 | Google Gemini API e Groq API              | Futuro; chaves do usuário criptografadas no banco                                               |
| Hospedagem         | Cloudflare Pages                          | Publicação via integração Git                                                                    |
| Versionamento      | GitHub                                    | Cada parte do roadmap é um conjunto de commits                                                   |

Pontos conferidos na documentação oficial (acesso em 2026-11-30):

- Tailwind CSS v4: instalação como plugin do Vite (`npm install tailwindcss @tailwindcss/vite`, plugin registrado no `vite.config.ts`) e folha de estilo com `@import "tailwindcss"` (https://tailwindcss.com/docs/installation). A diretiva `@theme` define variáveis de tema que geram classes utilitárias e deve ficar no nível raiz do CSS principal (https://tailwindcss.com/docs/theme).
- Cloudflare Pages: o preset React (Vite) usa build command `npm run build` com diretório de saída `dist` (https://developers.cloudflare.com/pages/configuration/build-configuration/).

## 4. Frontend

### 4.1 React 19 + Vite 7 + TypeScript estrito

- SPA construída pelo Vite; o Cloudflare Pages serve apenas os estáticos do `dist/`.
- `vite.config.ts` registra os plugins `@vitejs/plugin-react` e `@tailwindcss/vite` e cria o alias `@` apontando para `./src`.
- `tsconfig.json` (frontend): `target ES2022`, `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `isolatedModules`, paths `@/*`, `include: ["src", "vite.config.ts"]`.
- A checagem de tipos é separada do empacotamento (`tsc --noEmit`) e roda antes do build (ver seção 9).

### 4.2 Tailwind CSS v4 e tema

- `src/styles/global.css` importa o Tailwind (`@import "tailwindcss"`) e define os tokens da paleta em um bloco `@theme`.
- Em Tailwind v4, cada variável de tema (por exemplo, no namespace `--color-*`) gera classes utilitárias correspondentes, conforme a documentação oficial; a customização vive no CSS, não em arquivo de configuração legado.
- A paleta usada no `@theme` é a identidade visual descrita na seção 12.

### 4.3 React Router v7 em library mode

- Pacote único `react-router` (decisão do dono do projeto).
- Library mode: o roteador é usado como biblioteca dentro da SPA tradicional do Vite, sem convenções de framework (roteamento por arquivo, renderização no servidor).
- As rotas são definidas centralizadamente em `src/routes.tsx`, compostas por `src/App.tsx` e inicializadas por `src/main.tsx`.
- Rotas ainda não implementadas apontam para `PagePlaceholderPage`, que informa honestamente qual parte do roadmap entregará aquela página (dados em `src/config/roadmap.ts`).

## 5. Backend serverless — Cloudflare Pages Functions

- Diretório `functions/` na raiz do repositório; o roteamento é por arquivo, ou seja, a estrutura do diretório define as rotas HTTP.
- `functions/api/health.ts`: endpoint atual `/api/health`, consumido por `src/services/api/health.ts`.
- `functions/api/_middleware.ts`: middleware compartilhado pelas rotas `/api`.
- `functions/README.md`: convenção local de criação de Functions.
- TypeScript com `@cloudflare/workers-types`; checagem dedicada via `tsconfig.functions.json` (script `typecheck:functions`).
- Responsabilidades planejadas para as Functions (detalhamento PROPOSTA, ajustável pelo dono):

  - validação server-side dos dados de entrada (o navegador não é confiável);
  - chamadas às APIs de IA (Gemini e Groq) sem expor chaves ao frontend;
  - cifragem e decifragem das chaves de IA com `MASTER_KEY`;
  - acesso administrativo ao Supabase apenas quando necessário, com `SUPABASE_SERVICE_ROLE_KEY`.

## 6. Dados — Supabase (PostgreSQL e Auth)

- Banco PostgreSQL gerenciado pelo Supabase; o frontend acessa com a anon key e a proteção real é a Row Level Security (RLS).
- Supabase Auth para sessão e autenticação (Parte 3).
- **Arquivos importados (Parte 4):** o texto dos PDFs, DOCX, TXT e Markdown é extraído no próprio navegador (pdfjs-dist e mammoth, carregados sob demanda) e apenas o texto validado e sanitizado é gravado na tabela `materials`. O Supabase Storage não é usado nesta etapa — menos superfície de abuso e nenhum binário no banco (ver SEGURANCA.md, seção 10).
- Diretório `supabase/`: `README.md` com schema aplicado, políticas de RLS e convenção de migrations; `migrations/` com 7 arquivos (0001 a 0007).
- Biblioteca cliente: `@supabase/supabase-js`, encapsulada em `src/services/supabase/client.ts`; a camada de serviços (`categorias.ts`, `cursos.ts`, `materiais.ts`, `anotacoes.ts`) mapeia as linhas do banco para os contratos de `src/types/domain.ts` e traduz erros para PT-BR.
- Regra de segurança: a service_role key jamais chega ao navegador (ver SEGURANCA.md).

## 7. Camada de IA (futura)

- Provedores previstos: Google Gemini API e Groq API.
- As chaves de IA do usuário são armazenadas CRIPTOGRAFADAS no banco; nada de chave em texto puro no Supabase.
- A chave mestra `MASTER_KEY` fica como segredo na Cloudflare e só é usada dentro das Pages Functions (cifragem AES-GCM via WebCrypto).
- Gestão de chaves na página Integrações de IA (Parte 10); uso no Professor particular com IA (Parte 7), no Simulador de entrevistas (Parte 8) e na geração de cursos (Parte 11).
- O fluxo detalhado de criptografia e as regras associadas estão em SEGURANCA.md, seção 6.

## 8. Estrutura de diretórios

Estrutura real do repositório:

```text
academia9/
├─ index.html                  (PT-BR, manifest, ícones, fontes Inter, meta tags)
├─ package.json / tsconfig.json / tsconfig.functions.json / vite.config.ts / wrangler.toml / .env.example / .gitignore / .editorconfig / .nvmrc
├─ public/                     (favicon.svg, manifest.webmanifest, icons/, _headers, _redirects, _routes.json)
├─ functions/                  (Cloudflare Pages Functions; api/health.ts; api/_middleware.ts; README.md)
├─ supabase/                   (README.md com schema aplicado, RLS e convenção; migrations/ com 0001 a 0007)
├─ scripts/                    (publicar_cloudflare.sh — deploy direto com wrangler)
├─ docs/                       (ARQUITETURA, SEGURANCA, DEPLOY, ROADMAP)
└─ src/
   ├─ main.tsx / App.tsx / routes.tsx / vite-env.d.ts
   ├─ styles/global.css        (import tailwindcss, @theme com tokens da paleta)
   ├─ config/                  (app.ts, env.ts, navigation.ts, roadmap.ts)
   ├─ components/
   │  ├─ ui/                   (Button, Card, Input, Select, Textarea, Badge, Spinner, EmptyState, Logo, Modal, ConfirmDialog, button-styles)
   │  ├─ cursos/               (CursoFormDialog, AulaFormDialog + ModuloFormDialog)
   │  ├─ leitor/               (AnotacoesDaAula)
   │  ├─ MarkdownView.tsx
   │  └─ ErrorBoundary.tsx
   ├─ layouts/AppLayout.tsx    (sidebar desktop fixa, drawer mobile, skip-link)
   ├─ hooks/                   (useSidebar.ts, usePageTitle.ts, useApiHealth.ts)
   ├─ pages/                   (DashboardPage, LoginPage, MeusCursosPage, CursoDetalhePage, BibliotecaPage, ImportarPage, LeitorPage, AnotacoesPage, PagePlaceholderPage, NotFoundPage)
   ├─ services/supabase/       (client.ts, erros.ts, categorias.ts, cursos.ts, materiais.ts, anotacoes.ts)
   ├─ services/api/            (client.ts, health.ts — Functions)
   ├─ types/domain.ts          (contratos: CategorySlug, Course, CourseModule, Lesson, Note, Material, CursoComTrilha, AulaNaTrilha)
   ├─ utils/                   (cn.ts, importacao.ts — validação/extração, markdown.tsx — renderizador seguro)
   ├─ contexts/                (SessaoContext.tsx — autenticação; integrations/ reservado)
```

### 8.1 Raiz do repositório

| Arquivo                | Papel                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `index.html`           | HTML raiz em `lang="pt-BR"`; referências ao manifest e aos ícones; fontes Inter (pesos 400 a 700); meta tags de descrição, `theme-color` (#09090D) e Open Graph |
| `package.json`         | Scripts npm (seção 9), dependências e campo `engines` com Node >= 20.19                                            |
| `tsconfig.json`        | TypeScript estrito do frontend (inclui `src/` e `vite.config.ts`)                                                  |
| `tsconfig.functions.json` | TypeScript estrito das Functions (inclui `functions/`, tipos `@cloudflare/workers-types`)                       |
| `vite.config.ts`       | Plugins React e Tailwind; alias `@`                                                                                |
| `wrangler.toml`        | Configuração do projeto no Cloudflare Pages (`name = "academia9"`, `pages_build_output_dir = "dist"`); não contém valores secretos, apenas comentários |
| `.env.example`         | Modelo das variáveis de ambiente, com comentários explicando públicas x privadas; `.env` real nunca vai ao Git     |
| `.gitignore`           | Ignora `node_modules/`, `dist/`, `dev-dist/`, `.env`, `.env.*` (exceto `.env.example`) e `.wrangler/`              |
| `.editorconfig`        | Padronização de formato entre editores                                                                             |
| `.nvmrc`               | Versão do Node fixada em 22                                                                                        |

### 8.2 public/

- `favicon.svg`, `manifest.webmanifest` e `icons/`: base do PWA (ícones em SVG — `favicon.svg` e `icons/icon.svg`, este último registrado no manifest com purpose any + maskable).
- `_headers`: cabeçalhos de segurança aplicados às respostas (ver SEGURANCA.md, seção 7).
- `_redirects`: regras de redirecionamento da SPA.
- `_routes.json`: limita a invocação de Functions a `/api/*`. Conforme a documentação oficial do Cloudflare Pages, esse arquivo controla quando as Functions são invocadas (listas `include` e `exclude`, com `exclude` tendo prioridade) e é gerado automaticamente quando existe um diretório de Functions; sem ele, toda requisição invocaria a Function.

### 8.3 functions/

- `api/health.ts`, `api/_middleware.ts` e `README.md`, conforme a seção 5.

### 8.4 supabase/

- `README.md`: schema aplicado, políticas de RLS, instruções de aplicação e convenção de migrations.
- `migrations/`: 7 arquivos idempotentes (0001 helpers; 0002 categorias; 0003 cursos; 0004 módulos; 0005 aulas; 0006 anotações; 0007 materiais da biblioteca).

### 8.5 scripts/

- `publicar_cloudflare.sh`: deploy direto no Cloudflare Pages com wrangler (Caminho B de DEPLOY.md, seção 5.1).

### 8.6 src/

- `main.tsx` (bootstrap do React), `App.tsx` (composição raiz), `routes.tsx` (tabela de rotas), `vite-env.d.ts` (tipos do cliente Vite).
- `styles/global.css`: `@import "tailwindcss"` + `@theme` com os tokens da paleta.
- `config/`: `app.ts` (metadados do app), `env.ts` (leitura centralizada das variáveis `VITE_`), `navigation.ts` (itens do menu + conjunto `PAGINAS_IMPLEMENTADAS`) e `roadmap.ts` (status por parte).
- `components/ui/`: Button, Card, Input, Select, Textarea, Badge, Spinner, EmptyState, Logo, Modal, ConfirmDialog e button-styles (primitivas reutilizáveis).
- `components/cursos/`: formulários de curso, módulo e aula (diálogos com validação) usados pelas páginas da Parte 4; `components/leitor/`: painel de anotações da aula (Parte 5); `components/MarkdownView.tsx`: renderização de Markdown.
- `components/ErrorBoundary.tsx`: fronteira de erro global da aplicação.
- `layouts/AppLayout.tsx`: sidebar fixa no desktop, drawer no mobile e skip-link de acessibilidade.
- `hooks/`: `useSidebar.ts` (estado do drawer), `usePageTitle.ts` (título por página) e `useApiHealth.ts` (status real do backend).
- `pages/`: DashboardPage, LoginPage, MeusCursosPage, CursoDetalhePage, BibliotecaPage, ImportarPage, LeitorPage, AnotacoesPage (Partes 3 a 5), PagePlaceholderPage (páginas futuras) e NotFoundPage.
- `services/supabase/`: `client.ts` (cliente singleton), `erros.ts` (tradução PT-BR + helpers de consulta), `categorias.ts`, `cursos.ts` (inclui `carregarTrilha` — acervo aninhado em até 3 consultas), `materiais.ts` e `anotacoes.ts`; `services/api/`: cliente HTTP para as Functions.
- `types/domain.ts`: contratos do domínio — `CategorySlug`, `Course`, `CourseModule`, `Lesson`, `Note`, `Material`, `CursoComTrilha`, `AulaNaTrilha`.
- `utils/`: `cn.ts` (classes condicionais), `importacao.ts` (validação, limites e extração de PDF/DOCX/TXT/MD com `import()` dinâmico) e `markdown.tsx` (renderizador de Markdown sem `innerHTML`).
- `contexts/`: `SessaoContext.tsx` (autenticação, Parte 3); `integrations/` reservado.

### 8.7 Critério de organização

- Organização por responsabilidade: components, pages, layouts, hooks, services, types, utils, contexts, config, integrations e styles. Uma responsabilidade nova ganha pasta própria em vez de crescer dentro das existentes.

## 9. Scripts npm e ambiente de execução

| Script                | Comando                                         | Função                                                      |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| `dev`                 | `vite`                                          | Servidor de desenvolvimento com HMR                          |
| `typecheck`           | `tsc --noEmit`                                  | Checagem de tipos do frontend                                |
| `typecheck:functions` | `tsc -p tsconfig.functions.json --noEmit`       | Checagem de tipos das Functions                              |
| `build`               | `npm run typecheck && npm run typecheck:functions && vite build` | Pipeline completo; falha se qualquer typecheck falhar |
| `preview`             | `vite preview`                                  | Pré-visualização do build local                              |

- Node >= 20.19 (campo `engines` do package.json); `.nvmrc` fixado em 22; no Cloudflare Pages, `NODE_VERSION = 22` (ver DEPLOY.md).

## 10. Variáveis de ambiente

| Variável                    | Escopo          | Tipo no Cloudflare            | Estado  | Uso                                                              |
| --------------------------- | --------------- | ----------------------------- | ------- | ----------------------------------------------------------------- |
| `VITE_SUPABASE_URL`         | Frontend        | Variável (plain text)         | Definida | URL do projeto Supabase                                          |
| `VITE_SUPABASE_ANON_KEY`    | Frontend        | Variável (plain text)         | Definida | Chave anon pública; a proteção real é a RLS                       |
| `MASTER_KEY`                | Pages Functions | Secret                        | Futura   | Chave mestra da criptografia das chaves de IA                     |
| `SUPABASE_SERVICE_ROLE_KEY` | Pages Functions | Secret                        | Futura   | Acesso administrativo ao Supabase, só se uma Function precisar    |

Regras:

- Tudo com prefixo `VITE_` é público por definição (vai para o bundle); nenhum segredo usa `VITE_`.
- `.env.example` é o único arquivo de ambiente versionado e não contém valores; `.env` é ignorado pelo Git.
- Segredos são definidos apenas na Cloudflare Pages, como Secrets; `wrangler.toml` não guarda valores secretos.
- A leitura das variáveis no frontend é centralizada em `src/config/env.ts`.

## 11. Hierarquia de conteúdo e contratos de domínio

- Hierarquia de conteúdo: Curso > Categoria > Módulos > Aulas > Conteúdo escrito > Anotações > Exercícios > Conclusão.
- Categorias profissionais (10): Gerência, Encarregado, Supervisão, Liderança, Gestão comercial, Gestão de estoque, Recursos humanos, Comunicação, Gestão de pessoas, Desenvolvimento profissional.
- Contratos em `src/types/domain.ts`: `CategorySlug`, `Course`, `CourseModule`, `Lesson`, `Note`, `Material` (Parte 4) e as composições `CursoComTrilha`/`AulaNaTrilha` (usadas pelas páginas de cursos e pelo Leitor). Esses contratos espelham o schema aplicado no banco e evoluem junto com ele.

## 12. Identidade visual

| Cor              | Hex       | Uso                                       |
| ---------------- | --------- | ------------------------------------------ |
| Preto            | `#09090D` | Fundo principal (também no `theme-color`)  |
| Preto secundário | `#121218` | Fundo alternativo                          |
| Superfícies      | `#19151F` | Cards, sidebar, blocos elevados            |
| Branco           | `#FFFFFF` | Texto principal                            |
| Cinza            | `#A1A1AA` | Texto secundário, bordas discretas         |
| Roxo neon        | `#A855F7` | Cor de destaque e de ação                  |
| Roxo luminoso    | `#B66CFF` | Detalhes e estados hover                   |

- Estilo: premium e minimalista, mobile-first, sem excesso de neon — o roxo aparece em destaques pontuais, não em blocos grandes.
- Tipografia: Inter (pesos 400 a 700), carregada no `index.html` com `preconnect` para os domínios de fontes.

## 13. Páginas e rotas (14 previstas)

| Página                  | Parte prevista | Status              |
| ----------------------- | -------------- | ------------------- |
| Dashboard               | 1              | Implementada        |
| Meus cursos             | 4              | Implementada        |
| Biblioteca              | 4              | Implementada        |
| Gerar curso com IA      | 11             | Placeholder         |
| Importar materiais      | 4              | Implementada        |
| Leitor de aulas         | 5              | Implementada        |
| Anotações               | 5              | Implementada        |
| Exercícios e avaliações | 6              | Placeholder         |
| Professor particular IA | 7              | Placeholder         |
| Simulador de entrevistas| 8              | Placeholder         |
| Meu desempenho          | 9              | Placeholder         |
| Configurações           | 10             | Placeholder         |
| Integrações de IA       | 10             | Placeholder         |
| Lixeira                 | 10             | Placeholder         |

- Rotas implementadas: `/dashboard`, `/cursos`, `/cursos/:cursoId`, `/biblioteca`, `/importar`, `/leitor` (query `?aula=<id>`) e `/anotacoes`, todas atrás de `RequireAuth` (Parte 3). Demais páginas usam o placeholder honesto com a parte prevista.
- O mapeamento página x parte acompanha o roadmap; se o dono ajustar a ordem das partes, atualiza-se também `navigation.ts` e `roadmap.ts`.

## 14. Estado atual e evolução

- Partes 1 a 5 de 12 concluídas (detalhes na ROADMAP.md).
- Próxima etapa: Parte 6 — exercícios, avaliações e progresso (marcação de conclusão de aulas e Dashboard com dados reais).
- Antes de cada nova parte, revisar: ROADMAP.md (escopo), SEGURANCA.md (regras que se aplicam) e DEPLOY.md (variáveis de ambiente novas, se houver).
