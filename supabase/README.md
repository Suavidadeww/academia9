# Supabase — banco de dados, autenticação e storage

Partes 2, 4, 6 e 7 concluídas: o schema da plataforma está versionado em
`supabase/migrations/`, com Row Level Security ativa em todas as tabelas,
seed das 10 categorias profissionais, a tabela `materials` da Biblioteca
(Parte 4), as tabelas de exercícios/progresso (Parte 6) e as tabelas do
Professor particular IA (Parte 7). O cliente frontend continua em
`src/services/supabase/client.ts`, usando apenas a **anon key** (pública,
protegida pela RLS).

## Estado atual

- 9 migrations idempotentes cobrindo `categories`, `courses`, `modules`,
  `lessons`, `notes`, `materials`, `exercises`, `exercise_attempts`,
  `lesson_progress`, `ai_keys`, `tutor_conversations` e `tutor_messages`,
  com RLS, índices, triggers e constraints.
- Seed das 10 categorias profissionais (slugs espelham `CategorySlug` em
  `src/types/domain.ts`).
- `interview_sessions`, `ai_settings` e `trash` continuam planejados
  (Partes 8 a 10).
- Autenticação implementada na Parte 3 (Supabase Auth, e-mail/senha): a UI
  exige sessão válida (`RequireAuth`) e o banco exige `authenticated` em toda
  escrita/leitura de usuário — duas camadas sobre o mesmo `auth.uid()`.
- CRUD de cursos/módulos/aulas (Parte 4), Leitor e anotações (Parte 5),
  exercícios/progresso (Parte 6) e conversas do tutor (Parte 7) consomem
  estas tabelas pela camada de serviços em `src/services/supabase/`.

## Como aplicar as migrations

### Caminho A — SQL Editor (recomendado para a primeira aplicação)

1. Abra o projeto em supabase.com → **SQL Editor** → **New query**.
2. Cole e execute os arquivos **nesta ordem**, um por vez:
   `0001_helpers.sql`, `0002_categories.sql`, `0003_courses.sql`,
   `0004_modules.sql`, `0005_lessons.sql`, `0006_notes.sql`,
   `0007_materials.sql`, `0008_exercicios.sql`, `0009_ia.sql`.
3. Verificação rápida: rode `select count(*) from public.categories;` — o
   resultado deve ser **10**.

> Projeto já com as migrations anteriores aplicadas? Basta executar **apenas
> o `0008_exercicios.sql` e o `0009_ia.sql`** — todas as migrations são
> idempotentes.

### Caminho B — Supabase CLI

```bash
supabase link --project-ref <project_ref>
supabase db push
```

Todas as migrations são idempotentes (`create table if not exists`,
`drop policy if exists` antes de cada política, seed com
`on conflict do nothing`): reexecutar não duplica dados nem quebra.

## Schema final (Partes 2 a 7)

Hierarquia de conteúdo: **Curso → Módulos → Aulas (conteúdo escrito) →
Anotações → Exercícios → Progresso**, com `courses.category_id` apontando para
o catálogo global de `categories`, a Biblioteca guardando o texto extraído dos
arquivos importados em `materials` e o Professor IA usando `ai_keys` (chaves
cifradas), `tutor_conversations` e `tutor_messages`.

| Tabela | Responsabilidade | Colunas principais |
| --- | --- | --- |
| `categories` | Catálogo global das 10 categorias profissionais (seed) | `id`, `slug` (único), `label`, `created_at` |
| `courses` | Cursos do usuário, com categoria opcional | `id`, `user_id`, `category_id`, `title`, `description`, `created_at`, `updated_at`, `deleted_at` |
| `modules` | Módulos de cada curso, com ordem | `id`, `user_id`, `course_id`, `title`, `position`, `created_at`, `deleted_at` |
| `lessons` | Aulas em Markdown (`content_md`), com ordem | `id`, `user_id`, `module_id`, `title`, `content_md`, `position`, `created_at`, `deleted_at` |
| `notes` | Anotações livres ou vinculadas a uma aula | `id`, `user_id`, `lesson_id` (nulo = livre), `body`, `created_at`, `updated_at`, `deleted_at` |
| `materials` | Texto extraído dos arquivos importados (Biblioteca, Parte 4) | `id`, `user_id`, `title`, `source_format` (`pdf\|docx\|txt\|md`), `size_bytes`, `content_md`, `created_at`, `updated_at`, `deleted_at` |
| `exercises` | Exercícios por aula (Parte 6) | `id`, `user_id`, `lesson_id`, `exercise_type` (`multipla_escolha\|dissertativa`), `question_md`, `options` (JSONB), `correct_option`, `answer_md`, `explanation_md`, `position`, `created_at`, `updated_at`, `deleted_at` |
| `exercise_attempts` | Respostas já corrigidas (Parte 6) | `id`, `user_id`, `exercise_id`, `selected_option`, `answer_md`, `correct`, `created_at` |
| `lesson_progress` | Aula concluída — uma linha por aula (Parte 6) | `id`, `user_id`, `lesson_id`, `completed_at`, unique (`user_id`, `lesson_id`) |
| `ai_keys` | Chave de IA cifrada, uma por provedor (Parte 7) | `id`, `user_id`, `provider` (`gemini\|groq`), `cipher_b64`, `iv_b64`, `created_at`, `updated_at`, unique (`user_id`, `provider`) |
| `tutor_conversations` | Conversas do Professor IA (Parte 7) | `id`, `user_id`, `title`, `provider`, `lesson_id`, `material_id`, `created_at`, `updated_at`, `deleted_at` |
| `tutor_messages` | Mensagens das conversas (Parte 7) | `id`, `user_id`, `conversation_id`, `role` (`user\|assistant`), `content`, `created_at` |

Detalhes de integridade:

- Toda tabela de usuário tem `user_id uuid not null default auth.uid()`
  com FK para `auth.users (id) on delete cascade`.
- **FK composta** `(course_id, user_id)` em `modules` e `(module_id, user_id)`
  em `lessons`: o banco garante que o dono do filho é o dono do pai — um
  cliente malicioso não consegue anexar conteúdo a curso alheio.
- Excluir um curso remove módulos, aulas e notas vinculadas em cascata.
  Excluir uma aula remove apenas as notas dela (notas livres permanecem).
- `deleted_at` reserva a exclusão lógica da lixeira (Parte 10); enquanto
  nulo, o registro está ativo. Na Parte 4 a exclusão é definitiva (com
  confirmação na UI), pois a lixeira ainda não existe.
- Triggers `set_updated_at` mantêm `updated_at` em `courses`, `notes` e
  `materials`.
- Constraints de forma: títulos entre 1 e 200 caracteres, `position >= 1`,
  descrição até 2000 caracteres, `materials.source_format` restrito a
  `pdf|docx|txt|md` e `materials.content_md` limitado a 500.000 caracteres
  (mesmo cap aplicado na extração client-side).

## Row Level Security

RLS habilitada nas 6 tabelas. Padrão do dono (tabelas de usuário):

```sql
create policy courses_owner_all
  on public.courses
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

- `categories` é catálogo global: apenas `select` para `authenticated`;
  escrita fica reservada a seeds/migrations (ou service_role, que bypassa RLS).
- **Sem sessão válida** (role anon): nenhuma linha é retornada e nenhuma
  escrita é aceita — é isso que torna a anon key pública por design.
- `revoke all ... from anon` por tabela é defesa extra em camada, além da RLS.
- Comportamento validado em PostgreSQL real (18/18 testes: bloqueio de anon,
  isolamento entre usuários, FK composta, cascade, triggers e seed).

## Autenticação (Parte 3)

- Login e cadastro por e-mail/senha na página `/login`, via
  `SessaoContext` (`src/contexts/SessaoContext.tsx`) com `onAuthStateChange`.
- Configuração no painel (detalhes em `docs/DEPLOY.md`, seção 4.1):
  Authentication > URL Configuration > Site URL = domínio do app; confirmação
  de e-mail opcional (desativada = acesso imediato); com a conta do dono
  criada, desativar "Allow new users to sign up".
- A sessão persiste no navegador (`persistSession` no client) e o `user_id`
  default de cada tabela usa o `auth.uid()` da sessão autenticada.

## Convenções de migrations

- Arquivos numerados: `0001_<tema>.sql`, `0002_<tema>.sql`, ...
- Toda tabela de usuário inclui `user_id uuid not null default auth.uid()`.
- RLS habilitada em todas as tabelas; política padrão do dono (acima).
- Migrations idempotentes: `if not exists`, `drop policy if exists`,
  `on conflict do nothing`.

## Segurança

- A `service_role key` nunca vai para o navegador; se alguma Function precisar
  de acesso administrativo, a chave fica como segredo na Cloudflare.
- Chaves de IA nunca em texto puro: criptografia do lado do servidor
  (AES-GCM com `MASTER_KEY` — Parte 10).
- Regras completas em [SEGURANCA.md](../docs/SEGURANCA.md), seções 4 e 6.
