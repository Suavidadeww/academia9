# Segurança — ACADEMIA 9

Este documento mapeia cada regra de segurança do projeto para a prática correspondente, indicando se já está implementada ou se é planejada (com a parte do roadmap em que entra). Documentos relacionados: [ARQUITETURA.md](ARQUITETURA.md), [DEPLOY.md](DEPLOY.md) e [ROADMAP.md](ROADMAP.md).

## 1. Princípios

- O navegador não é confiável: qualquer dado que chega do cliente é validado no servidor (Pages Functions) e no banco (Row Level Security).
- Menor privilégio: o frontend usa a anon key com RLS; a service_role key existe apenas no servidor e somente se alguma Function realmente precisar de acesso administrativo.
- Segredo nenhum no bundle do frontend: tudo com prefixo `VITE_` é público por definição.
- Defesa em profundidade: cabeçalhos de segurança + RLS + validação server-side + criptografia das chaves de IA se complementam; nenhum desses mecanismos, sozinho, é considerado suficiente.
- O app é single user, mas isso não reduz o padrão exigido: a anon key do Supabase é pública e qualquer pessoa que a tenha precisa esbarrar na RLS sem uma sessão válida.

## 2. Mapa de credenciais

| Credencial                   | Onde vive                          | Onde NUNCA pode aparecer                            | Estado    |
| ---------------------------- | ---------------------------------- | ---------------------------------------------------- | ---------- |
| `VITE_SUPABASE_URL`          | `.env` local e Cloudflare Pages    | n/a — é pública por design                           | Implementada |
| `VITE_SUPABASE_ANON_KEY`     | `.env` local e Cloudflare Pages    | Nunca substituindo uma service_role key              | Implementada |
| `MASTER_KEY`                 | Secret na Cloudflare Pages         | Git, `.env` versionado, frontend, prefixo `VITE_`, logs | Implementada (Parte 7) |
| `SUPABASE_SERVICE_ROLE_KEY`  | Secret na Cloudflare Pages         | Navegador, Git, prefixo `VITE_`, bundle do frontend  | Futura (nenhuma Function precisa de bypass de RLS) |
| Chaves Gemini/Groq do usuário | Criptografadas no banco (Supabase) | Texto puro no banco, frontend, logs                 | Implementada (Parte 7) |

Regras fixas já refletidas no repositório:

- Nenhum segredo em variável com prefixo `VITE_` (comentários do `.env.example` deixam isso explícito).
- Nunca usar a service_role key no lugar da anon key no navegador.
- `.env.example` contém apenas nomes e comentários, nunca valores reais.

## 3. Separação de configuração pública e privada

- Dois mundos distintos: `.env.example` (versionado, modelo sem valores) x `.env` (local, ignorado pelo Git).
- `.gitignore` cobre `.env` e `.env.*`, com exceção explícita de `!.env.example`, além de `node_modules/`, `dist/`, `dev-dist/` e `.wrangler/`.
- No Cloudflare Pages:

  - `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` entram como variáveis (plain text), pois são públicas por design;
  - `MASTER_KEY` e `SUPABASE_SERVICE_ROLE_KEY` entram apenas como Secrets e somente quando as partes futuras precisarem.

- `wrangler.toml` não contém valores secretos; traz apenas comentários apontando os comandos de criação de Secrets.
- `src/config/env.ts` centraliza a leitura das variáveis no frontend, o que facilita auditar exatamente o que é público.

## 4. Acesso ao Supabase e Row Level Security

- O navegador fala com o Supabase apenas com a anon key; a documentação oficial do Supabase descreve que a API opera em conjunto com a Row Level Security do PostgreSQL (https://supabase.com/docs/guides/api).
- Política padrão implementada (Parte 2): o usuário só enxerga e manipula os próprios dados, via comparação com `auth.uid()` nas políticas de cada tabela (por exemplo, linhas cuja coluna de usuário corresponde à sessão autenticada).
- Sem uma sessão válida, a anon key não deve ler nem escrever nada: é isso que torna seguro expô-la no frontend.
- `SUPABASE_SERVICE_ROLE_KEY` (que bypassa a RLS) fica apenas no servidor, para operações administrativas pontuais dentro de uma Function, se existirem.
- Exemplo do padrão aplicado (migration 0003, tabela de cursos como ilustração):

```sql
alter table public.courses enable row level security;

create policy courses_owner_all on public.courses
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

- Estado atual (Parte 2 concluída): políticas de RLS criadas nas migrations de
  `supabase/migrations/` para `categories`, `courses`, `modules`, `lessons` e
  `notes`, documentadas no `README.md` de `supabase/`. Comportamento validado
  em PostgreSQL real: sem sessão válida nenhuma leitura nem escrita é aceita;
  usuários autenticados só alcançam as próprias linhas. Tabelas das Partes 6
  a 10 receberão o mesmo padrão ao nascerem.
- Estado atual (Parte 3 concluída): a área privada do frontend fica atrás de
  `RequireAuth` (sessão do Supabase Auth); visitante não chega a carregar
  nenhuma tela de dados. A guarda de rotas é conveniência de UX — a barreira
  real dos dados continua sendo a RLS, que vale para qualquer cliente.
- Estado atual (Partes 4 e 5 concluídas): as páginas de cursos, biblioteca,
  importação, leitor e anotações consomem o banco somente pela anon key com
  as políticas do dono (`courses_owner_all`, `modules_owner_all`,
  `lessons_owner_all`, `materials_owner_all`, `notes_owner_all`). A migration
  `0007_materials.sql` aplica o mesmo padrão à nova tabela `materials`.
- Estado atual (Partes 6 e 7 concluídas): as tabelas `exercises`,
  `exercise_attempts`, `lesson_progress` (0008) e `ai_keys`,
  `tutor_conversations`, `tutor_messages` (0009) nasceram com o mesmo padrão
  de RLS do dono. As Functions de IA (`functions/api/ia/`) acessam o banco
  via PostgREST com o token do PRÓPRIO usuário — nenhum bypass de RLS.
- Recomendação single user (Parte 3): com a conta do dono criada, desativar
  "Allow new users to sign up" no provedor de e-mail do Supabase para impedir
  cadastros de terceiros.

## 5. Pages Functions como camada de servidor

- `functions/api/**` roda no servidor da Cloudflare — único lugar com acesso a segredos.
- Regra central: não confiar no navegador. Toda escrita relevante passa por validação na Function (sessão válida, forma dos dados, limites de tamanho) antes de tocar no banco ou chamar APIs externas.
- `functions/api/_middleware.ts` é o ponto único para checagens comuns das rotas `/api` (desenho das validações futuras: PROPOSTA).
- O endpoint atual `/api/health` não lida com dados sensíveis.
- As rotas estáticas não invocam Functions: `public/_routes.json` restringe a invocação a `/api/*`. Conforme a documentação oficial do Cloudflare Pages, o `_routes.json` controla quando as Functions são invocadas (listas `include`/`exclude`, com `exclude` tendo prioridade sobre `include`), o que reduz a superfície de execução de código server-side a apenas o que foi previsto (https://developers.cloudflare.com/pages/functions/routing/).

## 6. Criptografia das chaves de IA — implementada (Parte 7)

Fluxo implementado para cada chave de IA (Gemini/Groq) cadastrada pelo usuário:

1. O usuário cadastra a chave no diálogo "Chaves de IA" da página Professor particular IA (a gestão completa/unificada continua na Parte 10).
2. A chave é enviada por HTTPS a `POST /api/ia/chaves` com o token de sessão do Supabase no cabeçalho `Authorization`.
3. A Function valida a sessão contra `/auth/v1/user` e cifra a chave com AES-GCM (API WebCrypto do worker) usando `MASTER_KEY`, mantida como segredo na Cloudflare.
4. Somente o texto cifrado (`cipher_b64`) e o nonce/IV (`iv_b64`) são persistidos na tabela `ai_keys` (via PostgREST com o token do próprio usuário — RLS ativa).
5. A decifragem acontece apenas em memória, dentro da Function `POST /api/ia/tutor`, no momento da chamada à IA; a variável sai de escopo ao fim da requisição.

Justificativa do AES-GCM: cifra autenticada, que entrega confidencialidade e integridade na mesma operação, e disponível na API WebCrypto executada nos workers da Cloudflare.

Regras associadas (todas implementadas e verificáveis no código de `functions/api/ia/`):

- A chave de IA nunca fica em texto puro no banco (`ai_keys` guarda apenas cifra + IV).
- A chave de IA nunca é logada (nenhum `console.log`; mensagens de erro genéricas sem conteúdo da chave).
- A chave nunca volta ao frontend depois do envio; o frontend só vê metadados (provedor com chave cadastrada ou não — rota `GET /api/ia/chaves` devolve apenas a lista de provedores).
- `MASTER_KEY` nunca usa prefixo `VITE_`, nunca vai ao Git e nunca é logada; sem ela configurada, as rotas de IA devolvem 503 com mensagem orientadora (nada é decifrado nem chamado).
- Perda da `MASTER_KEY` implica perder acesso às chaves cifradas: as rotas sinalizam o erro de decifragem e pedem re-cadastro da chave do provedor (procedimento completo na Parte 10).
- As conversas do tutor (`tutor_conversations`/`tutor_messages`) ficam no Supabase sob RLS do dono; a rota de IA é stateless e valida forma/limites do corpo (máx. 12 mensagens, 16.000 caracteres por mensagem, contexto capado em 60.000).

## 7. Cabeçalhos de segurança — implementado

Aplicados via `public/_headers`, servidos pela infraestrutura do Cloudflare Pages:

| Header                   | Valor                              | Proteção                                                     |
| ------------------------ | ---------------------------------- | ------------------------------------------------------------- |
| `X-Frame-Options`        | `DENY`                             | Impede que a página seja enquadrada em iframes (clickjacking) |
| `X-Content-Type-Options` | `nosniff`                          | Impede sniffing de MIME type                                  |
| `Referrer-Policy`        | `strict-origin-when-cross-origin`  | Limita os dados enviados no cabeçalho Referer                 |
| `Permissions-Policy`     | `camera=(), microphone=(), geolocation=()` | Bloqueia câmera, microfone e geolocalização           |

- O app não precisa de câmera, microfone nem geolocalização; o bloqueio explícito reduz superfície de abuso em navegadores comprometidos.
- Futuro (PROPOSTA): adicionar Content-Security-Policy quando as integrações de IA entrarem, com allowlist explícita dos domínios de API usados.

## 8. Higiene de repositório — implementado

- `.gitignore` cobre `.env` e `.env.*` (exceto `.env.example`), além de artefatos locais (`node_modules/`, `dist/`, `dev-dist/`, `.wrangler/`).
- `.env.example` é o único arquivo de ambiente no Git e não contém valores.
- `wrangler.toml` sem segredos.
- Regra de rotina antes de cada commit: nenhum token ou chave no código, em fixtures, em mensagens de commit ou em capturas de tela documentadas.

## 9. Checagem de tipos estrita — implementado

- `strict: true` em `tsconfig.json` (frontend) e em `tsconfig.functions.json` (Functions), com `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` e `isolatedModules`.
- O script `build` executa os dois typechecks antes do `vite build`: código mal tipado não vai para produção.
- A tipagem estrita reduz erros comuns que viram falha de segurança na prática (valores `undefined` assumidos como válidos, `any` implícito atravessando camadas).

## 10. Riscos futuros e mitigações planejadas

| Risco                                        | Quando entra | Mitigação planejada                                                                                       |
| -------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------- |
| Importação de PDF, DOCX, TXT e Markdown      | Parte 4      | **Implementada na Parte 4:** validação de extensão e MIME no cliente, limites por formato (5 MB TXT/MD, 15 MB PDF/DOCX), cap de 500.000 caracteres (reforçado por constraint no banco), sanitização do texto (quebras normalizadas, caracteres de controle removidos) e extração com bibliotecas especializadas (pdfjs-dist e mammoth) carregadas sob demanda — ver `src/utils/importacao.ts` |
| Custo das APIs de IA (Gemini/Groq)           | Partes 7 e 11| Limites de uso configuráveis pelo dono, estimativa antes de operações longas, acompanhamento de consumo     |
| Abuso das rotas `/api`                       | Partes 7 e 11| **Parcialmente implementada na Parte 7:** rate limiting básico por usuário em memória nas rotas de IA (12 req/min, reset por janela); backoff no cliente entra com a Parte 11 |
| Prompt injection via conteúdo importado      | Parte 7      | **Implementada na Parte 7:** conteúdo entra como DADOS entre delimitadores `===CONTEUDO_DE_ESTUDO_INICIO/FIM===` com instrução de sistema que ignora ordens vindas do material; conteúdo capado em 60.000 caracteres por requisição |
| Vazamento de chave de IA                     | Parte 10     | **Implementada na Parte 7:** criptografia AES-GCM + `MASTER_KEY`; rotação de chave na UI (re-cadastro substitui); remoção da chave no diálogo de chaves (revogação definitiva no portal do provedor é manual) |
| Perda da `MASTER_KEY`                        | Parte 10     | Rotas sinalizam erro de decifragem e pedem re-cadastro; procedimento completo de re-cadastro documentado na Parte 10 |
| Upload abusivo ao Supabase Storage           | Não aplicável| A Parte 4 não usa Storage: apenas o TEXTO extraído e validado é gravado na tabela `materials` (nenhum binário chega ao servidor) |
| Regressão de headers ou de `_routes.json`    | Contínuo     | Checklist de segurança por release (seção 12) e inspeção do build                                           |
| Conteúdo importado renderizado na UI         | Parte 4      | Markdown e textos são sempre nós React escapados — nenhuma chamada a `innerHTML` (ver `src/utils/markdown.tsx` e `MarkdownView`) |

## 11. Resumo: regra -> prática

| Regra                                        | Prática no projeto                                                     | Status                     |
| -------------------------------------------- | ----------------------------------------------------------------------- | --------------------------- |
| Nunca expor segredos no frontend             | Prefixo `VITE_` restrito a dados públicos; segredos só como Secrets na Cloudflare | Implementada (política) |
| Nunca service_role no navegador              | `SUPABASE_SERVICE_ROLE_KEY` é Secret de servidor; nenhuma Function atual a usa (PostgREST + token do usuário cobre tudo) | Implementada (política) |
| Separação config pública x privada           | `.env.example` versionado x segredos na Cloudflare; `.env` fora do Git   | Implementada                |
| Supabase acessado só com anon key + RLS      | `client.ts` com anon key; políticas RLS criadas nas Partes 2, 4, 6 e 7  | Implementada                |
| Validação de dados nas Functions             | Rotas de IA validam sessão, forma e limites do corpo antes de qualquer ação | Implementada (rotas de IA) |
| Chaves de IA criptografadas com MASTER_KEY   | AES-GCM via WebCrypto nas Functions; só cifra no banco                  | Implementada (Parte 7)     |
| Headers de segurança                         | `public/_headers` com os quatro cabeçalhos da seção 7                    | Implementada                |
| `.env` fora do Git                           | `.gitignore` cobre `.env` e `.env.*`                                     | Implementada                |
| `wrangler.toml` sem segredos                 | Apenas comentários e configuração de build                               | Implementada                |
| Type check estrito                           | `build` roda os dois typechecks antes do empacotamento                   | Implementada                |

## 12. Checklist de segurança por release (PROPOSTA)

- [ ] `npm run build` verde (inclui os dois typechecks).
- [ ] Nenhuma variável `VITE_` nova carregando dado sensível.
- [ ] Nenhum segredo em arquivo versionado (revisar diff antes do push).
- [ ] `_headers` e `_routes.json` presentes no build publicado.
- [ ] Toda rota `/api` nova tem validação server-side.
- [ ] Nenhum log contendo chave, token ou dado de sessão.
- [ ] Políticas de RLS revisadas para qualquer tabela nova.

## 13. Documentos relacionados

- ARQUITETURA.md — onde vivem os componentes citados aqui (Functions, `public/`, `config/`).
- DEPLOY.md — onde e como configurar variáveis e Secrets no Cloudflare Pages.
- ROADMAP.md — em qual parte do roadmap cada item planejado desta página entra.
