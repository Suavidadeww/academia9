-- 0007 — Materiais da Biblioteca (conteúdo importado)
--
-- Cada material guarda o TEXTO EXTRAÍDO de um arquivo importado
-- (PDF, DOCX, TXT ou Markdown) em `content_md`. O arquivo original NÃO é
-- enviado ao Supabase Storage: a extração acontece no navegador, o texto é
-- validado e sanitizado (limites em src/utils/importacao.ts e regras em
-- docs/SEGURANCA.md, seção 10) e só o texto — já delimitado — é persistido.
--
-- `deleted_at` reserva a exclusão lógica da lixeira (Parte 10 do roadmap);
-- enquanto nulo, o material está ativo.
--
-- Regras de acesso (RLS): o dono lê, cria, edita e exclui apenas as próprias
-- linhas; sem sessão válida nada é legível nem escrevível.

create table if not exists public.materials (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid()
                 references auth.users (id) on delete cascade,
  title          text not null,
  source_format  text not null,
  size_bytes     bigint not null default 0,
  content_md     text not null default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  constraint materials_title_length
    check (char_length(title) between 1 and 200),
  constraint materials_source_format_valid
    check (source_format in ('pdf', 'docx', 'txt', 'md')),
  constraint materials_content_length
    check (char_length(content_md) <= 500000),
  constraint materials_size_non_negative check (size_bytes >= 0)
);

create index if not exists materials_user_updated_idx
  on public.materials (user_id, updated_at desc);

alter table public.materials enable row level security;

drop policy if exists materials_owner_all on public.materials;
create policy materials_owner_all
  on public.materials
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.materials from anon;
grant select, insert, update, delete on public.materials to authenticated;

-- Mantém updated_at em toda alteração de linha.
drop trigger if exists materials_set_updated_at on public.materials;
create trigger materials_set_updated_at
  before update on public.materials
  for each row
  execute function public.set_updated_at();
