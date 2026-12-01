-- 0004 — Módulos de curso
--
-- Cada módulo pertence a um curso e tem posição de exibição. A FK composta
-- (course_id, user_id) -> courses (id, user_id) garante, no nível do banco,
-- que o dono do módulo é sempre o mesmo dono do curso — mesmo que um cliente
-- malicioso envie user_id diferente do curso referenciado.
--
-- Regras de acesso (RLS): padrão do dono via auth.uid().

create table if not exists public.modules (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid()
            references auth.users (id) on delete cascade,
  course_id uuid not null,
  title     text not null,
  position  integer not null default 1,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint modules_title_length check (char_length(title) between 1 and 200),
  constraint modules_position_positive check (position >= 1),
  -- Chave única composta que permite aos filhos (lessons) garantir que o
  -- dono da aula é o mesmo dono do módulo via FK composta.
  constraint modules_id_user_id_key unique (id, user_id),
  constraint modules_course_fk
    foreign key (course_id, user_id)
    references public.courses (id, user_id)
    on delete cascade
);

create index if not exists modules_course_position_idx
  on public.modules (course_id, position);
create index if not exists modules_user_id_idx on public.modules (user_id);

alter table public.modules enable row level security;

drop policy if exists modules_owner_all on public.modules;
create policy modules_owner_all
  on public.modules
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.modules from anon;
grant select, insert, update, delete on public.modules to authenticated;
