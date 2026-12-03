-- 0009 — Professor particular com IA (Parte 7)
--
-- * `ai_keys`: chaves Gemini/Groq do usuário, armazenadas SOMENTE cifradas
--   com AES-GCM pela Cloudflare Function usando a `MASTER_KEY` (segredo do
--   servidor — docs/SEGURANCA.md, seção 6). O banco nunca vê a chave em
--   texto puro; o frontend nunca vê a chave depois do cadastro.
-- * `tutor_conversations`: conversas do chat com o professor IA, com
--   contexto opcional (aula do acervo ou material da Biblioteca).
-- * `tutor_messages`: mensagens de cada conversa (user / assistant).
--
-- Regras de acesso (RLS): padrão do dono via auth.uid().

-- ---------------------------------------------------------------------------
-- ai_keys — chaves cifradas por provedor
-- ---------------------------------------------------------------------------

create table if not exists public.ai_keys (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
             references auth.users (id) on delete cascade,
  provider   text not null,
  cipher_b64 text not null,
  iv_b64     text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_keys_provider_valid
    check (provider in ('gemini', 'groq')),
  constraint ai_keys_uma_por_provedor
    unique (user_id, provider),
  constraint ai_keys_cipher_nao_vazio
    check (char_length(cipher_b64) between 8 and 4096),
  constraint ai_keys_iv_nao_vazio
    check (char_length(iv_b64) between 8 and 256)
);

create index if not exists ai_keys_user_idx on public.ai_keys (user_id);

alter table public.ai_keys enable row level security;

drop policy if exists ai_keys_owner_all on public.ai_keys;
create policy ai_keys_owner_all
  on public.ai_keys
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.ai_keys from anon;
grant select, insert, update, delete on public.ai_keys to authenticated;

drop trigger if exists ai_keys_set_updated_at on public.ai_keys;
create trigger ai_keys_set_updated_at
  before update on public.ai_keys
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- tutor_conversations — conversas salvas no histórico
-- ---------------------------------------------------------------------------

create table if not exists public.tutor_conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
             references auth.users (id) on delete cascade,
  title      text not null,
  provider   text not null,
  lesson_id  uuid
             references public.lessons (id) on delete set null,
  material_id uuid
             references public.materials (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint tutor_conversations_title_length
    check (char_length(title) between 1 and 200),
  constraint tutor_conversations_provider_valid
    check (provider in ('gemini', 'groq'))
);

create index if not exists tutor_conversations_user_updated_idx
  on public.tutor_conversations (user_id, updated_at desc);

alter table public.tutor_conversations enable row level security;

drop policy if exists tutor_conversations_owner_all on public.tutor_conversations;
create policy tutor_conversations_owner_all
  on public.tutor_conversations
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.tutor_conversations from anon;
grant select, insert, update, delete on public.tutor_conversations to authenticated;

drop trigger if exists tutor_conversations_set_updated_at on public.tutor_conversations;
create trigger tutor_conversations_set_updated_at
  before update on public.tutor_conversations
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- tutor_messages — mensagens das conversas
-- ---------------------------------------------------------------------------

create table if not exists public.tutor_messages (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  conversation_id uuid not null
                  references public.tutor_conversations (id) on delete cascade,
  role            text not null,
  content         text not null,
  created_at      timestamptz not null default now(),
  constraint tutor_messages_role_valid
    check (role in ('user', 'assistant')),
  constraint tutor_messages_content_length
    check (char_length(content) between 1 and 100000)
);

create index if not exists tutor_messages_conversation_idx
  on public.tutor_messages (conversation_id, created_at);

alter table public.tutor_messages enable row level security;

drop policy if exists tutor_messages_owner_all on public.tutor_messages;
create policy tutor_messages_owner_all
  on public.tutor_messages
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.tutor_messages from anon;
grant select, insert, update, delete on public.tutor_messages to authenticated;
