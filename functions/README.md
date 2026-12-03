# Cloudflare Pages Functions (backend serverless)

Este diretório é publicado automaticamente pelo Cloudflare Pages: cada arquivo
`functions/api/<rota>.ts` vira um endpoint `/api/<rota>`.

## Convenções

- **TypeScript tipado** com `@cloudflare/workers-types` (`PagesFunction<Env>`),
  verificado por `npm run typecheck:functions` (tsconfig.functions.json).
- **Segredos apenas aqui**: nunca no frontend, nunca com prefixo `VITE_`.
  Definir como variáveis tipo *Secret* na Cloudflare (ou
  `npx wrangler pages secret put NOME`). O objeto `env` da Function recebe os
  valores em runtime.
- **Nunca confiar no navegador**: toda Function valida método, payload,
  tamanho e permissão antes de qualquer operação.
- **Validação + resposta JSON** padronizadas; erros retornam status correto e
  mensagem sem vazamento de detalhes internos.
- `_middleware.ts` aplica cabeçalhos de segurança a todas as respostas /api/*.
- Arquivos iniciados com `_` não viram rotas.

## Endpoints atuais

| Rota | Método | Função |
| --- | --- | --- |
| `/api/health` | GET | Verificação de disponibilidade (sem segredos) |
| `/api/ia/chaves` | POST / GET / DELETE | Cadastro, metadados e remoção das chaves de IA — cifradas com AES-GCM + `MASTER_KEY` (Parte 7) |
| `/api/ia/tutor` | POST | Tutoria conversacional Gemini/Groq com chave decifrada em memória (Parte 7) |

Helpers de `functions/api/ia/` (arquivos sem rota, importados pelas rotas):
`crypto.ts` (AES-GCM), `comum.ts` (verificação de sessão, corpo JSON, rate
limiting) e `provedores.ts` (chamadas Gemini/Groq + prompt de sistema com
proteção contra prompt injection). Todas as rotas de IA exigem
`Authorization: Bearer <token do Supabase>` e usam `SUPABASE_URL`,
`SUPABASE_ANON_KEY` (runtime) e `MASTER_KEY` (Secret) — ver docs/DEPLOY.md.

## Endpoints futuros (partes seguintes)

- `/api/import/*` — extração de texto de PDF/DOCX (sob demanda).
