-- 0006 — Anotações pessoais
--
-- Anotações do usuário: podem estar vinculadas a uma aula (lesson_id) ou ser
-- livres (lesson_id nulo), conforme o contrato `Note` de src/types/domain.ts.
-- Excluir a aula remove as notas vinculadas a ela (on delete cascade);
-- notas livres não são afetadas.
--
-- Regras de acesso (RLS): padrão do dono via auth.uid().

create table if not exists public.notes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid()
            references auth.users (id) on delete cascade,
  lesson_id uuid
            references public.lessons (id) on delete cascade,
  body      text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint notes_body_not_empty check (char_length(body) >= 1)
);

create index if not exists notes_lesson_id_idx on public.notes (lesson_id);
create index if not exists notes_user_updated_idx
  on public.notes (user_id, updated_at desc);

alter table public.notes enable row level security;

drop policy if exists notes_owner_all on public.notes;
create policy notes_owner_all
  on public.notes
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;

-- Mantém updated_at em toda alteração de linha.
drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row
  execute function public.set_updated_at();
