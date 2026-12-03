# ACADEMIA 9

Plataforma pessoal de formação profissional com inteligência artificial, 100%
baseada em conteúdo escrito — sem vídeos, sem aulas ao vivo. Criada para
preparar para funções de **gerente, encarregado, supervisor, coordenador e
líder de equipe**: cursos gerados por IA, módulos e aulas organizados,
anotações, exercícios, simulador de entrevistas e acompanhamento de progresso.

Este repositório contém as **Partes 1 a 5 de 12** concluídas: fundação técnica
e identidade visual, banco de dados Supabase (migrations + RLS), autenticação
com rotas protegidas, CRUD de cursos/módulos/aulas com importação de
materiais (PDF, DOCX, TXT e Markdown) e leitor de aulas com anotações.
O plano completo está em [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack oficial

| Camada | Tecnologia |
| --- | --- |
| Frontend | React 19 + Vite + TypeScript (strict) |
| Estilos | Tailwind CSS v4 (`@tailwindcss/vite`, tema em `@theme`) |
| Rotas | React Router v7 (library mode, pacote `react-router`) |
| Backend | Cloudflare Pages Functions (`functions/`) |
| Banco de dados | Supabase PostgreSQL |
| Autenticação | Supabase Auth — e-mail/senha, sessão persistente e rotas protegidas |
| Armazenamento | Sem Storage: o texto dos arquivos é extraído no navegador (pdfjs-dist + mammoth sob demanda) e só o texto é gravado |
| IA futura | Google Gemini API + Groq API, chaves criptografadas |
| Hospedagem | Cloudflare Pages |
| Versionamento | GitHub |

## Estrutura de diretórios

```
academia9/
├─ index.html                  # PT-BR, manifest, ícones, fontes, meta tags
├─ package.json                # Scripts npm (sem dependências desnecessárias)
├─ tsconfig.json               # TypeScript estrito para src/
├─ tsconfig.functions.json     # TypeScript estrito para functions/
├─ vite.config.ts              # Plugin React + Tailwind + alias @/
├─ wrangler.toml               # Configuração Cloudflare Pages
├─ .env.example                # Modelo de variáveis (sem credenciais reais)
├─ public/                     # _headers, _redirects, _routes.json,
│                              # manifest.webmanifest, favicon.svg, icons/
├─ functions/                  # Cloudflare Pages Functions (/api/health)
├─ supabase/                   # 7 migrations versionadas, RLS e categorias
├─ scripts/                    # publicar_cloudflare.sh (deploy direto com wrangler)
├─ docs/                       # ARQUITETURA, SEGURANCA, DEPLOY, ROADMAP
└─ src/
   ├─ components/              # ui/ (Button, Card, Modal, ConfirmDialog...), cursos/, leitor/, MarkdownView
   ├─ layouts/                 # AppLayout (sidebar desktop + drawer mobile)
   ├─ pages/                   # Login, Dashboard, Meus cursos, Curso detalhe, Biblioteca, Importar, Leitor, Anotações
   ├─ routes.tsx / App.tsx / main.tsx
   ├─ config/                  # app, env, navigation, roadmap
   ├─ hooks/                   # useSidebar, usePageTitle, useApiHealth
   ├─ services/                # supabase/ (client, erros, categorias, cursos, materiais, anotacoes) e api/
   ├─ types/                   # domain.ts (contratos do conteúdo)
   ├─ utils/                   # cn.ts, importacao.ts (extração), markdown.tsx (renderizador)
   ├─ contexts/                # SessaoContext (autenticação); integrations/ reservado
   └─ styles/global.css        # paleta ACADEMIA 9 em @theme
```

## Começando

Pré-requisito: Node.js 20.19+ (recomendado 22, ver `.nvmrc`).

```bash
npm install
cp .env.example .env      # preencher VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev
```

> Sem o `.env` preenchido o app abre normalmente: a conexão com o Supabase
> permanece pendente e é sinalizada com honestidade no Dashboard.

### Scripts

| Comando | Função |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (Vite) |
| `npm run typecheck` | TypeScript estrito em `src/` |
| `npm run typecheck:functions` | TypeScript estrito em `functions/` |
| `npm run build` | Typechecks + build de produção (saída em `dist/`) |
| `npm run preview` | Serve o build de produção localmente |
| `npm run cfdev` | Build + Functions locais com `wrangler pages dev` |
| `npm run deploy` | Build + deploy direto no Cloudflare Pages (requer `CLOUDFLARE_API_TOKEN`) |

## Identidade visual

Paleta oficial (tokens em `src/styles/global.css`):

| Token | Cor |
| --- | --- |
| `bg` | `#09090D` — preto principal |
| `bg-elev` | `#121218` — preto secundário |
| `surface` | `#19151F` — superfícies/cards |
| `fg` | `#FFFFFF` — texto principal |
| `fg-muted` | `#A1A1AA` — texto secundário |
| `primary` | `#A855F7` — roxo neon |
| `primary-lume` | `#B66CFF` — roxo luminoso |

Diretrizes: premium, minimalista e mobile-first; bordas finas, brilhos roxos
discretos (`shadow-glow`), animações suaves e legibilidade em primeiro lugar —
sem excesso de neon nem gradientes.

## Segurança (resumo)

- Segredos somente nas Cloudflare Pages Functions; nada de segredo em
  variáveis `VITE_`.
- Acesso ao Supabase apenas com anon key protegida por políticas RLS
  (implementadas nas Partes 2 e 4 e validadas em PostgreSQL real).
- Autenticação por e-mail/senha com rotas protegidas (`RequireAuth`) e logout
  com limpeza de estado (Parte 3); cadastro fechado a terceiros após criar a
  conta do dono.
- Importação de materiais: validação de tipo e tamanho no cliente, limites
  por formato, sanitização e cap de 500.000 caracteres; o arquivo original
  nunca é enviado — apenas o texto extraído (Parte 4).
- Conteúdo renderizado como nós React escapados, sem `innerHTML`
  (renderizador de Markdown da Parte 5).
- Chaves de IA (Gemini/Groq) criptografadas com `MASTER_KEY` mantida como
  segredo na Cloudflare (Parte 7).
- Cabeçalhos de segurança em `public/_headers` e nas respostas `/api/*`.

Detalhes em [docs/SEGURANCA.md](docs/SEGURANCA.md).

## Publicação

Passo a passo completo (GitHub → Cloudflare Pages → Supabase) em
[docs/DEPLOY.md](docs/DEPLOY.md). O código está publicado em
[github.com/Suavidadeww/academia9](https://github.com/Suavidadeww/academia9)
(branch `main`) e o site roda em `https://academia9.pages.dev` — todo push na
`main` dispara build e deploy automáticos (build `npm run build`, saída
`dist`, `NODE_VERSION=22`). Configuração do Supabase Auth: DEPLOY.md, seção 4.1.

## Situação (Partes 1 a 5)

- Fundação React + Vite + TypeScript + Tailwind v4, componentes UI reutilizáveis,
  layout responsivo e rotas mapeadas para as 14 páginas previstas.
- Functions com `/api/health` e middleware de segurança; PWA preparado
  (manifest + ícones SVG).
- Banco de dados Supabase: 7 migrations com RLS, seed das categorias e
  integridade referencial (FK composta, cascade, triggers).
- Autenticação: login/cadastro por e-mail/senha, contexto de sessão, rotas
  protegidas e logout — configuração do painel em `docs/DEPLOY.md`, seção 4.1.
- Parte 4: CRUD de cursos, módulos e aulas com confirmação de exclusão,
  associação às categorias profissionais, Biblioteca com busca e importação
  de PDF/DOCX/TXT/Markdown com extração de texto no navegador.
- Parte 5: Leitor de aulas tipográfico com navegação entre aulas e painel de
  anotações por aula; página Anotações com notas livres e vinculadas.
- Pendências operacionais: executar a migration `0007_materials.sql` no
  Supabase (se ainda não aplicada) — ver `docs/DEPLOY.md`, seção 4.
