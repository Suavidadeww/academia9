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

## Endpoints futuros (partes seguintes)

- `/api/ai/*` — chamadas às APIs Gemini/Groq usando a chave do usuário
  descriptografada em memória com `MASTER_KEY` (Parte 7).
- `/api/import/*` — extração de texto de PDF/DOCX (Parte 4).
