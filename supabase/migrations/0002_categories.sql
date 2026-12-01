-- 0002 — Categorias profissionais (catálogo global)
--
-- As 10 categorias são conteúdo do próprio sistema (não pertencem a um
-- usuário): descrevem as áreas de atuação previstas no roadmap — Gerência,
-- Encarregado, Supervisão, Liderança, etc. — e são cadastradas aqui via seed.
-- Os slugs espelham o tipo `CategorySlug` em src/types/domain.ts.
--
-- Regras de acesso (RLS):
--   * leitura permitida SOMENTE a usuários autenticados;
--   * sem sessão válida (role anon) nenhuma linha é retornada;
--   * não existe política de escrita para anon/authenticated: a escrita fica
--     reservada a seeds/migrations e, se um dia necessária, a service_role
--     (que bypassa RLS).

create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  label      text not null,
  created_at timestamptz not null default now(),
  constraint categories_label_not_empty check (char_length(label) >= 1)
);

alter table public.categories enable row level security;

drop policy if exists categories_authenticated_read on public.categories;
create policy categories_authenticated_read
  on public.categories
  for select
  to authenticated
  using (true);

-- Privilégios explícitos: anon não recebe grant nesta tabela
-- (defesa extra em camada além da própria RLS).
revoke all on public.categories from anon;
grant select on public.categories to authenticated;

-- Seed das 10 categorias profissionais (idempotente).
insert into public.categories (slug, label) values
  ('gerencia',                    'Gerência'),
  ('encarregado',                 'Encarregado'),
  ('supervisao',                  'Supervisão'),
  ('lideranca',                   'Liderança'),
  ('gestao-comercial',            'Gestão comercial'),
  ('gestao-estoque',              'Gestão de estoque'),
  ('recursos-humanos',            'Recursos humanos'),
  ('comunicacao',                 'Comunicação'),
  ('gestao-pessoas',              'Gestão de pessoas'),
  ('desenvolvimento-profissional','Desenvolvimento profissional')
on conflict (slug) do nothing;
