# Supabase — banco de dados, autenticação e storage

Na Parte 1 este diretório documenta a preparação. As migrations reais são
criadas na **Parte 2** (banco de dados).

## Estado atual

- Cliente frontend configurado em `src/services/supabase/client.ts` usando
  apenas a **anon key** (pública, protegida por RLS).
- Credenciais em `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (ver
  `.env.example`).
- `supabase/migrations/` reservada para os arquivos SQL da Parte 2.

## Schema planejado (PROPOSTA — Parte 2)

Hierarquia de conteúdo: **Curso → Categoria → Módulos → Aulas → Conteúdo
escrito → Anotações → Exercícios → Conclusão**.

| Tabela (prevista) | Responsabilidade |
| --- | --- |
| `categories` | Categorias profissionais (gerência, supervisão, liderança, ...) |
| `courses` | Cursos (gerados por IA ou manuais), com categoria |
| `modules` | Módulos de cada curso, com ordem |
| `lessons` | Aulas em texto (Markdown), com ordem |
| `notes` | Anotações pessoais do usuário |
| `exercises` / `attempts` | Exercícios, avaliações e tentativas |
| `learning_events` | Histórico de aprendizagem e progresso |
| `interview_sessions` | Sessões do simulador de entrevistas |
| `ai_settings` | Chaves Gemini/Groq **criptografadas** (AES-GCM com `MASTER_KEY`) |
| `trash` | Lixeira lógica (conteúdo excluído restaurável) |

## Convenções de migrations

- Arquivos numerados: `0001_<tema>.sql`, `0002_<tema>.sql`, ...
- Toda tabela de usuário inclui `user_id uuid not null default auth.uid()`.
- **RLS habilitada em todas as tabelas**; padrão de política:

```sql
alter table courses enable row level security;

create policy "Dono acessa os proprios cursos"
  on courses
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

## Segurança

- A `service_role key` nunca vai para o navegador; se alguma Function precisar
  de acesso administrativo, a chave fica como segredo na Cloudflare.
- Chaves de IA nunca em texto puro: criptografia do lado do servidor.
