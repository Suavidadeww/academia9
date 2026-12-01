-- 0005 — Aulas (conteúdo escrito)
--
-- Cada aula pertence a um módulo e guarda o conteúdo de estudo em Markdown
-- (`content_md`), conforme o contrato `Lesson` de src/types/domain.ts.
-- A FK composta (module_id, user_id) -> modules (id, user_id) replica o
-- padrão da Parte 4: dono da aula = dono do módulo = dono do curso.
--
-- Regras de acesso (RLS): padrão do dono via auth.uid().

create table if not exists public.lessons (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
             references auth.users (id) on delete cascade,
  module_id  uuid not null,
  title      text not null,
  content_md text not null default '',
  position   integer not null default 1,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint lessons_title_length check (char_length(title) between 1 and 200),
  constraint lessons_position_positive check (position >= 1),
  constraint lessons_module_fk
    foreign key (module_id, user_id)
    references public.modules (id, user_id)
    on delete cascade
);

create index if not exists lessons_module_position_idx
  on public.lessons (module_id, position);
create index if not exists lessons_user_id_idx on public.lessons (user_id);

alter table public.lessons enable row level security;

drop policy if exists lessons_owner_all on public.lessons;
create policy lessons_owner_all
  on public.lessons
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.lessons from anon;
grant select, insert, update, delete on public.lessons to authenticated;
