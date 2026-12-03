# Roadmap — ACADEMIA 9

Este documento organiza o desenvolvimento da plataforma em 12 partes. As Partes 1 a 7 estão concluídas; o detalhamento das Partes 8 a 12 é PROPOSTA — objetivo, escopo e critérios podem ser ajustados pelo dono do projeto antes de cada parte iniciar. A stack técnica é não negociável (ver ARQUITETURA.md) e não faz parte do que pode ser ajustado. Documentos relacionados: [ARQUITETURA.md](ARQUITETURA.md), [SEGURANCA.md](SEGURANCA.md) e [DEPLOY.md](DEPLOY.md).

## 1. Status atual

- Partes 1 a 7 de 12: concluídas (fundação/arquitetura, banco de dados Supabase, autenticação, cursos/biblioteca/importação, leitor/anotações, exercícios/progresso e professor particular com IA).
- Partes 8 a 12: planejadas, com detalhamento em nível de PROPOSTA (aberto a ajuste do dono).
- Cada parte fechada corresponde a um conjunto de commits por etapa e a deploys automáticos a cada push na `main` (ver DEPLOY.md).
- O projeto já está publicado em produção na Cloudflare Pages (`academia9.pages.dev`).

## 2. Visão geral das 12 partes

| Parte | Tema                                                        | Status                |
| ----- | ------------------------------------------------------------- | ---------------------- |
| 1     | Fundação, arquitetura e infraestrutura                        | Concluída              |
| 2     | Banco de dados Supabase (schema, migrations, RLS, categorias) | Concluída              |
| 3     | Autenticação e controle de acesso                             | Concluída              |
| 4     | Cursos, biblioteca e importação de materiais                  | Concluída              |
| 5     | Leitor de aulas e anotações                                   | Concluída              |
| 6     | Exercícios, avaliações e progresso                            | Concluída              |
| 7     | Professor particular com IA                                   | Concluída              |
| 8     | Simulador de entrevistas                                      | Planejada — PROPOSTA   |
| 9     | Meu desempenho e histórico                                    | Planejada — PROPOSTA   |
| 10    | Configurações, integrações de IA e lixeira                    | Planejada — PROPOSTA   |
| 11    | Geração de cursos com IA de ponta a ponta + PWA completo      | Planejada — PROPOSTA   |
| 12    | Auditoria de segurança, testes e publicação final             | Planejada — PROPOSTA   |

## 3. Parte 1 — Fundação (concluída)

- **Objetivo:** estabelecer a base técnica e visual do projeto: arquitetura, infraestrutura de deploy, identidade visual e esqueleto de navegação.
- **Escopo entregue:**

  - estrutura de diretórios por responsabilidade (`src/` com components, pages, layouts, hooks, services, types, utils, contexts, config, integrations e styles);
  - React 19 + Vite 7 + TypeScript estrito com dois `tsconfig` (frontend e Functions);
  - Tailwind CSS v4 com tema em `@theme` (`src/styles/global.css`);
  - React Router v7 em library mode com 14 rotas (Dashboard implementada, demais com placeholder honesto indicando a parte prevista);
  - componentes de UI (Button, Card, Input, Textarea, Badge, Spinner, EmptyState, Logo), ErrorBoundary e AppLayout (sidebar desktop, drawer mobile, skip-link);
  - Cloudflare Pages Functions com `/api/health` e middleware (`functions/api/`);
  - base de dados documentada (`supabase/README.md` com schema planejado, RLS e convenção de migrations; `migrations/` vazia);
  - infraestrutura de rotas e headers (`public/_headers`, `public/_redirects`, `public/_routes.json`);
  - identidade visual (paleta preto/roxo) e ícones PWA em SVG (`public/icons/icon.svg`);
  - scripts npm (`dev`, `typecheck`, `typecheck:functions`, `build`, `preview`) e `.env.example`.

- **O que NÃO entrou:** banco de dados real em uso, autenticação, qualquer funcionalidade de IA, conteúdo de cursos.
- **Critérios de conclusão (atendidos):** `npm run build` verde com os dois typechecks; rotas navegáveis com placeholders honestos; `/api/health` funcional; headers de segurança ativos; estrutura e convenções documentadas.

## 4. Parte 2 — Banco de dados Supabase (concluída)

- **Objetivo:** criar o schema PostgreSQL versionado com migrations e Row Level Security, alinhado aos contratos de `src/types/domain.ts`.
- **Escopo entregue:**

  - 6 migrations idempotentes (`supabase/migrations/0001` a `0006`) cobrindo categorias, cursos, módulos, aulas (conteúdo em Markdown) e anotações;
  - seed das 10 categorias profissionais: Gerência, Encarregado, Supervisão, Liderança, Gestão comercial, Gestão de estoque, Recursos humanos, Comunicação, Gestão de pessoas, Desenvolvimento profissional;
  - políticas de RLS em todas as tabelas (usuário só acessa os próprios dados via `auth.uid()`; sem sessão válida nada é legível nem escrevível);
  - FK composta garantindo que o dono de módulos/aulas é o dono do curso; exclusão em cascata; triggers de `updated_at`; índices de consulta;
  - `deleted_at` nas tabelas de conteúdo, reservando a exclusão lógica da lixeira (Parte 10);
  - schema validado em PostgreSQL real com stub do ambiente Supabase (18/18 testes: bloqueio de anon, isolamento entre usuários, FK composta, cascade, triggers e seed);
  - `supabase/README.md` atualizado com schema final e instruções de aplicação (SQL Editor e CLI).

- **O que NÃO entrou:** telas de CRUD (Parte 4), autenticação na UI (Parte 3), exercícios e IA.
- **Critérios de conclusão (atendidos):** migrations aplicáveis em projeto Supabase limpo (validado e idempotente); RLS ativa em todas as tabelas (leitura negada sem sessão válida, comprovada nos testes); typechecks e build verdes; documentação do `supabase/` coerente com o schema aplicado.

## 5. Parte 3 — Autenticação e controle de acesso (concluída)

- **Objetivo:** integrar o Supabase Auth e proteger as rotas da plataforma.
- **Escopo entregue:**

  - `SessaoContext` (`src/contexts/SessaoContext.tsx`): usuário da sessão, status derivado (`verificando`, `nao_configurado`, `autenticado`, `visitante`) e operações `entrar`, `cadastrar` e `sair`, com listener `onAuthStateChange` mantendo o estado sincronizado em tempo real;
  - `LoginPage` (`/login`): entrar e criar conta por e-mail/senha, com validação no cliente, mensagens de erro do Supabase traduzidas para PT-BR e aviso de confirmação de e-mail quando a confirmação está ativa no painel;
  - `RequireAuth` (`src/routes.tsx`): toda a área privada fica atrás de sessão válida — visitante é redirecionado a `/login` com memória do destino; o estado "Supabase não configurado" recebe tela honesta (`SupabaseNaoConfigurado`);
  - Logout no rodapé da sidebar (e-mail da conta + botão Sair), com limpeza de estado via listener;
  - Sessão persistente entre recarregamentos (`persistSession` do cliente, configurado na Parte 1) e recuperação de sessão em links de confirmação (`detectSessionInUrl`).

- **O que NÃO entra:** múltiplos usuários ou perfis de acesso (plataforma single user), recursos sociais (compartilhamento, convites), recuperação de senha por e-mail (futura).
- **Critérios de conclusão (atendidos):** rotas privadas só acessíveis com sessão válida (guarda de rotas no frontend, somada à RLS do banco); sessão persiste entre recarregamentos; logout limpa estado e volta ao login; build verde (96.5 KB gzip).

## 6. Parte 4 — Cursos, biblioteca e importação (concluída)

- **Objetivo:** permitir criar, organizar e importar conteúdo de estudo.
- **Escopo entregue:**

  - página Meus cursos com a listagem do acervo (cards com categoria, contagem de módulos/aulas e data de atualização) e criação de cursos com título, descrição e associação às 10 categorias profissionais do seed da Parte 2;
  - página de detalhe do curso (`/cursos/:cursoId`) com CRUD completo de módulos e aulas: criação, edição e exclusão — TODA exclusão passa por diálogo de confirmação descrevendo o efeito cascata (curso -> módulos/aulas/notas; módulo -> aulas/notas; aula -> notas);
  - edição de aulas em Markdown puro (textarea com contador), sem editor rico, conforme o escopo;
  - página Biblioteca com listagem dos materiais importados, busca simples por título e conteúdo, pré-visualização, edição (título e conteúdo) e exclusão com confirmação;
  - página Importar materiais: PDF, DOCX, TXT e Markdown com validação de extensão/MIME, limites por formato (5 MB para TXT/MD, 15 MB para PDF/DOCX), cap de 500.000 caracteres, sanitização do texto (normalização de quebras e remoção de caracteres de controle) e revisão do texto extraído antes de salvar;
  - extração de texto no próprio navegador: pdfjs-dist (PDF) e mammoth (DOCX) entram por `import()` dinâmico — só são baixados quando o usuário importa um desses formatos; o arquivo original NUNCA vai ao Supabase Storage, apenas o texto já validado;
  - migration `0007_materials.sql` criando a tabela `materials` (formato, tamanho, texto extraído) com o padrão de RLS do dono, trigger de `updated_at` e constraint de limite de conteúdo;
  - camada de serviços `src/services/supabase/` (cursos, categorias, materiais) com mapeamento snake_case -> tipos de `src/types/domain.ts` e tradução de erros do banco para PT-BR;
  - componentes reutilizáveis: `Modal`, `ConfirmDialog`, `Select` e renderizador de Markdown seguro (`src/utils/markdown.tsx`), sem `innerHTML`.

- **O que NÃO entrou:** leitor final de aulas (Parte 5), geração de conteúdo por IA (Partes 7 e 11), editor rico de formatação complexa, ordenação manual de módulos/aulas (posições seguem a ordem de criação), lixeira (exclusões nesta parte são definitivas; a lixeira com restauração é da Parte 10).
- **Critérios de conclusão (atendidos):** CRUD funcionando contra o banco com RLS ativa (toda consulta/filtro usa a sessão do Supabase Auth e as políticas do dono); importação aceita os 4 formatos e rejeita arquivos fora dos limites (validação client-side antes de qualquer leitura); conteúdo salvo aparece na listagem; build verde (typechecks + Vite).

## 7. Parte 5 — Leitor de aulas e anotações (concluída)

- **Objetivo:** tornar o estudo por texto confortável e permitir registro de notas.
- **Escopo entregue:**

  - página Leitor de aulas (`/leitor?aula=<id>`) com coluna de leitura de largura confortável (~65-70 caracteres), tipografia hierárquica do tema e renderização de Markdown segura (títulos, listas, negrito, itálico, código, citações e links http(s) com `noopener`);
  - navegação entre cursos, módulos e aulas: seletores no topo (com agrupamento por módulo), breadcrumb do contexto e botões Anterior/Próxima que percorrem o acervo na ordem dos módulos/posições;
  - aula sem conteúdo recebe estado honesto com atalho para edição em Meus cursos;
  - painel de anotações da aula corrente no rodapé do leitor: criação, edição e exclusão — notas nascem vinculadas à aula (`notes.lesson_id`);
  - página Anotações (`/anotacoes`) com todas as notas (vinculadas a aulas ou livres), busca por texto e contexto (curso › módulo › aula exibidos via join embutido do PostgREST), criação de notas livres, edição, exclusão com confirmação e atalho “Abrir no Leitor”;
  - camada de serviços de anotações com tradução de erros PT-BR e leitura do contexto da aula aproveitando as FKs do banco.

- **O que NÃO entrou:** marcação de progresso (Parte 6), tutoria por IA (Parte 7), exportação de anotações.
- **Critérios de conclusão (atendidos):** leitura confortável em tela de celular (coluna única, tipografia >= 15px, navegação por seletores e botões grandes); notas persistidas por aula e usuário via RLS (`notes_owner_all`); build verde.

## 8. Parte 6 — Exercícios, avaliações e progresso (concluída)

- **Objetivo:** transformar leitura em aprendizado medível.
- **Escopo entregue:**
  - migration `0008_exercicios.sql` criando `exercises` (tipo `multipla_escolha` ou `dissertativa`, enunciado, opções em JSONB, opção correta, resposta esperada e explicação), `exercise_attempts` (cada resposta já corrigida) e `lesson_progress` (marcação de aula concluída, única por aula) — todas com RLS do dono, índices, triggers e `deleted_at` reservado à lixeira;
  - página Exercícios e avaliações: criação de exercícios vinculados a aulas da trilha (curso › módulo › aula), filtro por curso, edição e exclusão sempre com confirmação;
  - múltipla escolha com correção automática no ato da resposta (correta destacada em verde, escolhida errada em vermelho) e dissertativa com autoavaliação orientada: resposta escrita, comparação com a resposta esperada e registro de acerto/erro;
  - explicação opcional apresentada junto do resultado; histórico por exercício (tentativas, acertos e resultado da última);
  - Leitor de aulas com botão "Marcar como concluída" e barra de progresso do curso corrente;
  - Dashboard com a seção "Seu progresso" em dados reais do banco: cursos, aulas, aulas concluídas, exercícios, tentativas, aproveitamento geral e progresso por curso.
- **O que NÃO entrou:** correção automática por IA nas dissertativas, certificados, gamificação, avaliação por módulo com nota composta.
- **Critérios de conclusão (atendidos):** conclusão de aula reflete no progresso do módulo, do curso e do Dashboard (dados reais, sob RLS); build verde.

## 9. Parte 7 — Professor particular com IA (concluída)

- **Objetivo:** tutoria conversacional baseada no conteúdo do próprio usuário.
- **Escopo entregue:**
  - migration `0009_ia.sql` criando `ai_keys` (chave SEMPRE cifrada: `cipher_b64` + `iv_b64`, uma por provedor), `tutor_conversations` (contexto opcional: aula ou material) e `tutor_messages` (user/assistant) — RLS do dono em todas;
  - Cloudflare Pages Functions em `functions/api/ia/`: `crypto.ts` (AES-GCM via WebCrypto com `MASTER_KEY`), `comum.ts` (verificação de sessão do Supabase no servidor, corpo JSON validado, rate limiting básico por usuário), `provedores.ts` (chamadas Gemini e Groq apenas server-side), `chaves.ts` (cadastro/atualização/remoção/consulta de metadados) e `tutor.ts` (tutoria);
  - fluxo de segurança conforme SEGURANCA.md, seção 6: a chave em texto puro existe apenas em memória dentro da Function; o banco guarda somente cifra + IV; o frontend nunca reexibe a chave; nenhum log contém chave ou token;
  - identidade: cada rota exige `Authorization: Bearer <token do Supabase>`, validado em `/auth/v1/user`; a leitura e a escrita da chave cifrada usam PostgREST com o MESMO token — a Function nunca bypassa a RLS;
  - página Professor particular IA: chat com respostas em Markdown (renderização segura), histórico de conversas salvas (criar, abrir, excluir), seleção de contexto por aula do acervo e provedor Gemini/Groq;
  - cadastro mínimo de chaves (antecipação do requisito da Parte 10, conforme a dependência prevista no roadmap): diálogo "Chaves de IA" com status por provedor, cadastro, rotação (substituição) e remoção;
  - proteção contra prompt injection vindo de conteúdo importado: material de estudo entra como DADOS entre delimitadores `===CONTEUDO_DE_ESTUDO_INICIO/FIM===` com instrução de sistema que ignora ordens vindas do conteúdo.
- **O que NÃO entrou:** geração de cursos completos (Parte 11), voz, áudio ou imagem; outros provedores além de Gemini e Groq (a gestão completa de chaves/preferences continua na Parte 10).
- **Critérios de conclusão (atendidos):** respostas contextualizadas com o conteúdo do curso; chave de IA ausente de logs e do frontend; rate limiting básico nas rotas de IA; build verde.
- **Requisito de deploy:** segredo `MASTER_KEY` na Cloudflare Pages (ver DEPLOY.md, seção 5) — sem ela, as rotas de IA devolvem 503 com mensagem orientadora.

## 10. Parte 8 — Simulador de entrevistas (PROPOSTA)

- **Objetivo:** treinar, por texto, situações reais de entrevistas para cargos de liderança.
- **O que entra:** página Simulador de entrevistas; sessões conduzidas por IA por categoria e cargo-alvo (gerente, encarregado, supervisor, coordenador, líder de equipe); perguntas, respostas do usuário e feedback escrito ao final; armazenamento das sessões.
- **O que NÃO entra:** áudio ou vídeo, agendamento de entrevistas, bancos de perguntas prontos.
- **Critérios de conclusão:** sessão completa com perguntas e feedback; histórico consultável; build verde.

## 11. Parte 9 — Meu desempenho e histórico (PROPOSTA)

- **Objetivo:** consolidar o histórico de aprendizagem e dar visão de evolução.
- **O que entra:** página Meu desempenho; histórico de aprendizagem (aulas concluídas, avaliações, sessões de estudo e de entrevista); indicadores derivados dos dados já existentes no banco.
- **O que NÃO entra:** comparações entre usuários (single user), metas gamificadas, relatórios exportados.
- **Critérios de conclusão:** indicadores conferem com os dados das partes anteriores; histórico completo e navegável; build verde.

## 12. Parte 10 — Configurações, integrações de IA e lixeira (PROPOSTA)

- **Objetivo:** centralizar preferências, gestão de chaves de IA e exclusão segura de conteúdo.
- **O que entra:** página Configurações (preferências do app); página Integrações de IA com cadastro, rotação e remoção de chaves Gemini/Groq — armazenadas apenas cifradas com AES-GCM e `MASTER_KEY` (SEGURANCA.md, seção 6); lixeira com exclusão lógica (soft delete), restauração e exclusão definitiva.
- **O que NÃO entra:** novos provedores de IA além de Gemini e Groq; compartilhamento de chaves entre apps.
- **Critérios de conclusão:** nenhuma chave em texto puro no banco, em logs ou no frontend; lixeira restaura itens e permite exclusão definitiva; procedimento de perda da `MASTER_KEY` documentado; build verde.

## 13. Parte 11 — Geração de cursos com IA + PWA completo (PROPOSTA)

- **Objetivo:** gerar cursos de ponta a ponta com IA e fechar a experiência como aplicativo instalável.
- **O que entra:** página Gerar curso com IA; fluxo de geração (briefing do tema e categoria -> estrutura de módulos e aulas -> conteúdo escrito por aula -> revisão e edição pelo dono -> publicação no acervo); limites de custo e acompanhamento de consumo (SEGURANCA.md, seção 10); PWA completo: instalação, ícones e funcionamento offline na medida da viabilidade.
- **O que NÃO entra:** geração em massa sem revisão do dono; conteúdo audiovisual; publicação automática sem edição.
- **Critérios de conclusão:** curso gerado passa por revisão antes de publicar; limites de custo respeitados; PWA instalável a partir do navegador; build verde.

## 14. Parte 12 — Auditoria de segurança, testes e publicação final (PROPOSTA)

- **Objetivo:** revisar o produto inteiro antes da publicação oficial.
- **O que entra:** auditoria da SEGURANCA.md contra o código real (segredos, RLS, headers, validações, criptografia); testes dos fluxos críticos de ponta a ponta; revisão de acessibilidade básica (skip-link, foco, contraste da paleta); atualização final de toda a documentação; publicação oficial.
- **O que NÃO entra:** funcionalidades novas de qualquer natureza.
- **Critérios de conclusão:** checklist de segurança integralmente atendido; fluxos críticos testados e documentados; documentação coerente com o código; plataforma publicada em estado final.

## 15. Mapa das 14 páginas por parte

| Página                  | Parte prevista | Observação                                  |
| ----------------------- | -------------- | -------------------------------------------- |
| Dashboard               | 1              | Implementada na Parte 1; progresso real desde a Parte 6 |
| Meus cursos             | 4              | Implementada na Parte 4 (com detalhe do curso) |
| Biblioteca              | 4              | Implementada na Parte 4                      |
| Importar materiais      | 4              | Implementada na Parte 4                      |
| Leitor de aulas         | 5              | Implementada na Parte 5; conclusão de aulas na Parte 6 |
| Anotações               | 5              | Implementada na Parte 5                      |
| Exercícios e avaliações | 6              | Implementada na Parte 6                      |
| Professor particular IA | 7              | Implementada na Parte 7 (chaves cifradas; gestão completa na Parte 10) |
| Simulador de entrevistas| 8              |                                              |
| Meu desempenho          | 9              |                                              |
| Configurações           | 10             |                                              |
| Integrações de IA       | 10             | Cadastro de chaves Gemini/Groq cifradas      |
| Lixeira                 | 10             |                                              |
| Gerar curso com IA      | 11             |                                              |

## 16. Identidade visual aplicada ao roadmap

- Paleta: preto `#09090D` (fundo principal), preto secundário `#121218`, superfícies `#19151F`, branco `#FFFFFF` (texto), cinza `#A1A1AA` (texto secundário), roxo neon `#A855F7` (destaque) e roxo luminoso `#B66CFF` (detalhes).
- Estilo premium e minimalista, mobile-first, sem excesso de neon: o roxo marca ações e destaques pontuais em todas as partes, inclusive nas telas de IA.
- Novos componentes de UI das Partes 2 a 12 devem nascer das primitivas já existentes em `src/components/ui/`, mantendo consistência visual.

## 17. Regras de evolução do roadmap

- A stack é não negociável; o detalhamento das partes é PROPOSTA e pode ser ajustado pelo dono a qualquer momento.
- Uma parte só é marcada como concluída quando todos os seus critérios de conclusão forem atendidos e o build estiver verde.
- Mudanças de escopo ou de ordem devem atualizar este documento e `src/config/roadmap.ts` (fonte dos placeholders), sempre em commits próprios.
- Antes de iniciar cada parte: revisar SEGURANCA.md para as regras que se aplicam e DEPLOY.md para variáveis de ambiente ou segredos novos.
