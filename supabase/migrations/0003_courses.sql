-- 0003 — Cursos
--
-- Cada curso pertence a um usuário (user_id com default auth.uid()) e pode
-- estar associado a uma categoria profissional. O conteúdo (description)
-- e o título seguem o contrato `Course` de src/types/domain.ts.
--
-- `deleted_at` reserva a exclusão lógica da lixeira (Parte 10 do roadmap);
-- enquanto nulo, o curso está ativo.
--
-- Regras de acesso (RLS): o dono lê, cria, edita e exclui apenas as próprias
-- linhas; sem sessão válida nada é legível nem escrevível.

create table if not exists public.courses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  category_id uuid
              references public.categories (id) on delete set null,
  title       text not null,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  constraint courses_title_length check (char_length(title) between 1 and 200),
  constraint courses_description_length
    check (description is null or char_length(description) <= 2000),
  -- Chave única composta que permite aos filhos (modules) garantir que o
  -- dono do módulo é o mesmo dono do curso via FK composta.
  constraint courses_id_user_id_key unique (id, user_id)
);

create index if not exists courses_user_id_idx on public.courses (user_id);
create index if not exists courses_category_id_idx on public.courses (category_id);
create index if not exists courses_user_updated_idx
  on public.courses (user_id, updated_at desc);

alter table public.courses enable row level security;

drop policy if exists courses_owner_all on public.courses;
create policy courses_owner_all
  on public.courses
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.courses from anon;
grant select, insert, update, delete on public.courses to authenticated;

-- Mantém updated_at em toda alteração de linha.
drop trigger if exists courses_set_updated_at on public.courses;
create trigger courses_set_updated_at
  before update on public.courses
  for each row
  execute function public.set_updated_at();
