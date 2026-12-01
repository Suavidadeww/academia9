-- 0001 — Helpers compartilhados do schema ACADEMIA 9
--
-- Cria a função de trigger que mantém `updated_at` sempre atualizado.
-- Ela é usada pelas migrations seguintes (courses e notes, as tabelas
-- cujo contrato em src/types/domain.ts expõe `updatedAt`).
--
-- Idempotente: pode ser executada novamente sem erro.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
