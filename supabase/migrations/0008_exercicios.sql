-- 0008 — Exercícios, tentativas e progresso de aulas (Parte 6)
--
-- Transforma leitura em aprendizado medível:
--   * `exercises`: exercícios vinculados a uma aula, de dois tipos —
--     'multipla_escolha' (correção automática) e 'dissertativa'
--     (autoavaliação comparando com a resposta esperada);
--   * `exercise_attempts`: cada resposta do usuário, já corrigida
--     (multipla escolha é corrigida no cliente por comparação com
--     correct_option; dissertativa é corrigida pelo próprio usuário);
--   * `lesson_progress`: marcação de aula concluída (uma linha por aula).
--
-- Excluir a aula remove exercícios, tentativas e progresso vinculados
-- (on delete cascade). `deleted_at` reserva a lixeira (Parte 10).
--
-- Regras de acesso (RLS): padrão do dono via auth.uid().

-- ---------------------------------------------------------------------------
-- lesson_progress — marcação de conclusão de aula
-- ---------------------------------------------------------------------------

create table if not exists public.lesson_progress (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  lesson_id    uuid not null
               references public.lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  constraint lesson_progress_uma_linha_por_aula
    unique (user_id, lesson_id)
);

create index if not exists lesson_progress_lesson_idx
  on public.lesson_progress (lesson_id);
create index if not exists lesson_progress_user_idx
  on public.lesson_progress (user_id);

alter table public.lesson_progress enable row level security;

drop policy if exists lesson_progress_owner_all on public.lesson_progress;
create policy lesson_progress_owner_all
  on public.lesson_progress
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.lesson_progress from anon;
grant select, insert, update, delete on public.lesson_progress to authenticated;

-- ---------------------------------------------------------------------------
-- exercises — exercícios por aula
-- ---------------------------------------------------------------------------

create table if not exists public.exercises (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid()
                 references auth.users (id) on delete cascade,
  lesson_id      uuid not null
                 references public.lessons (id) on delete cascade,
  exercise_type  text not null,
  question_md    text not null,
  options        jsonb,
  correct_option integer,
  answer_md      text,
  explanation_md text,
  position       integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  constraint exercises_type_valid
    check (exercise_type in ('multipla_escolha', 'dissertativa')),
  constraint exercises_question_length
    check (char_length(question_md) between 1 and 10000),
  constraint exercises_answer_length
    check (answer_md is null or char_length(answer_md) <= 20000),
  constraint exercises_explanation_length
    check (explanation_md is null or char_length(explanation_md) <= 20000),
  constraint exercises_options_multipla
    check (
      exercise_type <> 'multipla_escolha'
      or (
        jsonb_typeof(options) = 'array'
        and jsonb_array_length(options) between 2 and 8
        and correct_option is not null
        and correct_option >= 0
        and correct_option < jsonb_array_length(options)
      )
    ),
  constraint exercises_position_non_negative
    check (position >= 0)
);

create index if not exists exercises_lesson_idx on public.exercises (lesson_id);
create index if not exists exercises_user_updated_idx
  on public.exercises (user_id, updated_at desc);

alter table public.exercises enable row level security;

drop policy if exists exercises_owner_all on public.exercises;
create policy exercises_owner_all
  on public.exercises
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.exercises from anon;
grant select, insert, update, delete on public.exercises to authenticated;

drop trigger if exists exercises_set_updated_at on public.exercises;
create trigger exercises_set_updated_at
  before update on public.exercises
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- exercise_attempts — respostas já corrigidas
-- ---------------------------------------------------------------------------

create table if not exists public.exercise_attempts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  exercise_id     uuid not null
                  references public.exercises (id) on delete cascade,
  selected_option integer,
  answer_md       text,
  correct         boolean not null,
  created_at      timestamptz not null default now(),
  constraint exercise_attempts_answer_length
    check (answer_md is null or char_length(answer_md) <= 20000),
  constraint exercise_attempts_resposta_dissertativa
    check (
      answer_md is not null
      or selected_option is not null
    )
);

create index if not exists exercise_attempts_exercise_idx
  on public.exercise_attempts (exercise_id, created_at desc);
create index if not exists exercise_attempts_user_idx
  on public.exercise_attempts (user_id, created_at desc);

alter table public.exercise_attempts enable row level security;

drop policy if exists exercise_attempts_owner_all on public.exercise_attempts;
create policy exercise_attempts_owner_all
  on public.exercise_attempts
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.exercise_attempts from anon;
grant select, insert, update, delete on public.exercise_attempts to authenticated;
