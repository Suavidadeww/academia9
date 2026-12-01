# Roadmap — ACADEMIA 9

Este documento organiza o desenvolvimento da plataforma em 12 partes. As Partes 1 e 2 estão concluídas; o detalhamento das Partes 3 a 12 é PROPOSTA — objetivo, escopo e critérios podem ser ajustados pelo dono do projeto antes de cada parte iniciar. A stack técnica é não negociável (ver ARQUITETURA.md) e não faz parte do que pode ser ajustado. Documentos relacionados: [ARQUITETURA.md](ARQUITETURA.md), [SEGURANCA.md](SEGURANCA.md) e [DEPLOY.md](DEPLOY.md).

## 1. Status atual

- Partes 1 e 2 de 12: concluídas (fundação/arquitetura e banco de dados Supabase).
- Partes 3 a 12: planejadas, com detalhamento em nível de PROPOSTA (aberto a ajuste do dono).
- Cada parte fechada corresponde a um conjunto de commits por etapa e a deploys automáticos a cada push na `main` (ver DEPLOY.md).
- O projeto já está publicado em produção na Cloudflare Pages (`academia9.pages.dev`).

## 2. Visão geral das 12 partes

| Parte | Tema                                                        | Status                |
| ----- | ------------------------------------------------------------- | ---------------------- |
| 1     | Fundação, arquitetura e infraestrutura                        | Concluída              |
| 2     | Banco de dados Supabase (schema, migrations, RLS, categorias) | Concluída              |
| 3     | Autenticação e controle de acesso                             | Planejada — PROPOSTA   |
| 4     | Cursos, biblioteca e importação de materiais                  | Planejada — PROPOSTA   |
| 5     | Leitor de aulas e anotações                                   | Planejada — PROPOSTA   |
| 6     | Exercícios, avaliações e progresso                            | Planejada — PROPOSTA   |
| 7     | Professor particular com IA                                   | Planejada — PROPOSTA   |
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

## 5. Parte 3 — Autenticação e controle de acesso (PROPOSTA)

- **Objetivo:** integrar o Supabase Auth e proteger as rotas da plataforma.
- **O que entra:** forma de acesso definida pelo dono (ex.: e-mail e senha), contexto de sessão em React, rotas privadas com redirecionamento para login, logout com limpeza de estado, tratamento de sessão expirada e ajuste do cliente Supabase para persistir a sessão.
- **O que NÃO entra:** múltiplos usuários ou perfis de acesso (plataforma single user), recursos sociais (compartilhamento, convites).
- **Critérios de conclusão:** rotas privadas só acessíveis com sessão válida; sessão persiste entre recarregamentos; logout limpa estado e volta ao login; build verde.

## 6. Parte 4 — Cursos, biblioteca e importação (PROPOSTA)

- **Objetivo:** permitir criar, organizar e importar conteúdo de estudo.
- **O que entra:** páginas Meus cursos e Biblioteca; CRUD de cursos, módulos e aulas com confirmação antes de excluir; associação de cursos às categorias profissionais; importação de PDF, DOCX, TXT e Markdown com validação de tamanho e tipo (regras em SEGURANCA.md, seção 10); listagem e busca simples na biblioteca.
- **O que NÃO entra:** leitor final de aulas (Parte 5), geração de conteúdo por IA (Partes 7 e 11), editor rico de formatação complexa.
- **Critérios de conclusão:** CRUD funcionando contra o banco com RLS ativa; importação aceita os 4 formatos e rejeita arquivos fora dos limites; conteúdo salvo aparece na listagem; build verde.

## 7. Parte 5 — Leitor de aulas e anotações (PROPOSTA)

- **Objetivo:** tornar o estudo por texto confortável e permitir registro de notas.
- **O que entra:** página Leitor de aulas com tipografia e espaçamento pensados para leitura longa (mobile-first); navegação entre aulas e módulos; página Anotações; notas vinculadas a cada aula, com criação, edição e exclusão.
- **O que NÃO entra:** marcação de progresso (Parte 6), tutoria por IA (Parte 7), exportação de anotações.
- **Critérios de conclusão:** leitura confortável em tela de celular; notas persistidas por aula e usuário; build verde.

## 8. Parte 6 — Exercícios, avaliações e progresso (PROPOSTA)

- **Objetivo:** transformar leitura em aprendizado medível.
- **O que entra:** criação de exercícios e avaliações vinculados a aulas/módulos; página Exercícios e avaliações; registro de conclusão de aulas; progresso por aula, módulo e curso; Dashboard passando a exibir progresso real em vez de estado estático.
- **O que NÃO entra:** correção automática por IA, certificados, gamificação.
- **Critérios de conclusão:** conclusão de aula reflete no progresso do módulo e do curso; Dashboard mostra dados reais do banco; build verde.

## 9. Parte 7 — Professor particular com IA (PROPOSTA)

- **Objetivo:** tutoria conversacional baseada no conteúdo do próprio usuário.
- **O que entra:** página Professor particular IA; integração Gemini e Groq via Pages Functions (chave nunca no frontend); uso da chave cifrada com `MASTER_KEY` (mecanismo de SEGURANCA.md, seção 6); contexto do conteúdo das aulas nas respostas; conversas salvas no histórico; proteção contra prompt injection vindo de conteúdo importado.
- **O que NÃO entra:** geração de cursos completos (Parte 11), voz, áudio ou imagem; outros provedores além de Gemini e Groq.
- **Dependência a decidir pelo dono (PROPOSTA):** a gestão de chaves está prevista para a Parte 10; para esta parte funcionar, é necessário antecipar um cadastro mínimo de chave ou ajustar a ordem das partes.
- **Critérios de conclusão:** respostas contextualizadas com o conteúdo do curso; chave de IA ausente de logs e do frontend; rate limiting básico nas rotas de IA; build verde.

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

## 15. Mapa das 14 páginas por parte (PROPOSTA)

| Página                  | Parte prevista | Observação                                  |
| ----------------------- | -------------- | -------------------------------------------- |
| Dashboard               | 1              | Implementada na Parte 1; dados reais a partir da Parte 6 |
| Meus cursos             | 4              |                                              |
| Biblioteca              | 4              |                                              |
| Importar materiais      | 4              |                                              |
| Leitor de aulas         | 5              |                                              |
| Anotações               | 5              |                                              |
| Exercícios e avaliações | 6              |                                              |
| Professor particular IA | 7              | Depende da gestão de chaves (ver Parte 7)    |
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
