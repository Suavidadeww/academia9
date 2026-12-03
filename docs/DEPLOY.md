# Deploy — ACADEMIA 9

Este documento descreve os passos concretos para publicar o projeto: GitHub (versionamento), Supabase (banco, Auth e Storage) e Cloudflare Pages (hospedagem e deploy automático). Documentos relacionados: [ARQUITETURA.md](ARQUITETURA.md), [SEGURANCA.md](SEGURANCA.md) e [ROADMAP.md](ROADMAP.md).

## 1. Pré-requisitos

- Contas criadas em: GitHub, Cloudflare e Supabase.
- Node.js >= 20.19 instalado localmente (recomendado a versão 22; `.nvmrc` do projeto está fixado em 22).
- Git configurado localmente (`user.name` e `user.email`).
- Estado atual: Partes 1 a 7 concluídas (fundação, banco de dados Supabase, autenticação, cursos/biblioteca/importação, leitor/anotações, exercícios/progresso e professor particular com IA).

## 2. Ordem geral dos passos

1. ✅ Concluído — o código já está publicado no GitHub (`Suavidadeww/academia9`, branch `main`).
2. Criar o projeto no Supabase e copiar URL e anon key.
3. Criar o projeto no Cloudflare Pages conectado ao repositório, definir variáveis e fazer o primeiro deploy.
4. Preparar o ambiente de desenvolvimento local.
5. Adotar o fluxo de atualização contínua.

Observação: criar o Supabase antes de configurar as variáveis no Cloudflare evita editar o ambiente duas vezes.

## 3. Passo 1 — GitHub (✅ concluído)

- O código da Parte 1 já está publicado em
  [github.com/Suavidadeww/academia9](https://github.com/Suavidadeww/academia9),
  branch `main`, em commits organizados por etapa.
- Para clonar localmente:

```bash
git clone https://github.com/Suavidadeww/academia9.git
cd academia9
```

- Atualizações futuras seguem o fluxo da seção 7 (alterar, build local, commit,
  push) — cada push na `main` dispara o deploy no Cloudflare Pages.

## 4. Passo 2 — Supabase

- Criar um projeto no painel do Supabase (região de preferência do dono).
- Copiar as credenciais do projeto. Conforme a documentação oficial, a URL do projeto aparece na seção Integrations > Data API e as chaves de API em Settings > API Keys (https://supabase.com/docs/guides/api).
- Usar a anon key para `VITE_SUPABASE_ANON_KEY` — nunca a service_role key. A anon key é pública por design e a proteção real é a Row Level Security.
- Preencher o `.env` local a partir do `.env.example` com a URL e a anon key; os mesmos valores serão cadastrados no Cloudflare no passo 3.
- Migrations: aplicadas na Parte 2 (0001 a 0006). A Parte 4 adicionou a `0007_materials.sql` (tabela `materials` da Biblioteca). **A Parte 6 adiciona a `0008_exercicios.sql` (exercícios, tentativas e progresso de aulas) e a Parte 7 a `0009_ia.sql` (chaves de IA cifradas, conversas e mensagens do tutor) — se você já executou as anteriores, execute AGORA o `0008_exercicios.sql` e o `0009_ia.sql` no SQL Editor antes de usar as novas páginas**; em projeto novo, execute os 9 arquivos de `supabase/migrations/` em ordem (instruções em `supabase/README.md`).

### 4.1 Autenticação (Parte 3)

O acesso à plataforma usa Supabase Auth com e-mail e senha. No painel do Supabase:

1. **Provedor**: Authentication > Sign In / Providers > Email — já vem habilitado.
2. **Site URL**: Authentication > URL Configuration > Site URL — defina
   `https://academia9.pages.dev` (é para onde os links de confirmação voltam).
3. **Confirmação de e-mail**: para uso pessoal imediato, desative "Confirm email"
   em Authentication > Sign In / Providers > Email — a conta fica ativa no
   cadastro. Mantê-la ligada também funciona: com o Site URL configurado, o app
   recupera a sessão automaticamente quando o link de confirmação abre o domínio.
4. **Criar a conta do dono**: abra `https://academia9.pages.dev`, escolha
   "Criar conta" e cadastre seu e-mail com senha forte (mínimo de 8 caracteres).
5. **Fechar o cadastro para terceiros** (recomendado — plataforma single user):
   com a sua conta criada, desative "Allow new users to sign up" no mesmo
   provedor de e-mail. O login continua funcionando; novos cadastros são recusados.

Importante: as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` precisam
estar definidas no ambiente do Cloudflare antes do build — sem elas, o site
abre com a tela honesta "Supabase não configurado".

## 5. Passo 3 — Cloudflare Pages

- No painel da Cloudflare, entrar em Workers & Pages > Create application > Pages > Connect to Git e selecionar o repositório `academia9`.
- Build settings (preset React (Vite), ou preenchimento manual com os mesmos valores):

  - Build command: `npm run build`
  - Build output directory: `dist`

  Esses são os valores do preset React (Vite) na documentação oficial do Cloudflare Pages (https://developers.cloudflare.com/pages/configuration/build-configuration/).

- Environment variables (aplicar a Production e a Preview):

  | Variável                 | Valor                          | Tipo                         |
  | ------------------------ | ------------------------------ | ----------------------------- |
  | `NODE_VERSION`           | `22`                           | Variável (plain text)         |
  | `VITE_SUPABASE_URL`      | URL copiada do Supabase        | Variável (plain text)         |
  | `VITE_SUPABASE_ANON_KEY` | Anon key copiada do Supabase   | Variável (plain text)         |
  | `SUPABASE_URL`           | Mesma URL (sem `VITE_`)        | Variável (plain text)         |
  | `SUPABASE_ANON_KEY`      | Mesma anon key (sem `VITE_`)   | Variável (plain text)         |

- As variáveis `VITE_` ficam no bundle do frontend; as DUPLAS sem prefixo (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) são para o RUNTIME das Functions de IA (Parte 7) — o servidor usa a mesma URL/anon key (públicas por design) para validar a sessão do usuário e falar com o PostgREST sob RLS.

- Segredo OBRIGATÓRIO a partir da Parte 7 — criar ANTES de usar o Professor particular IA:

  - `MASTER_KEY`: segredo usado pelas Functions para cifrar/decifrar as chaves de IA (AES-GCM). Pode ser qualquer string aleatória longa (ex.: 64 caracteres). IMPORTANTE: quem gera a chave e a guarda em local seguro é o dono do projeto; se perder, as chaves de IA precisarão ser recadastradas.

  Duas formas de criar o Secret:

  - Dashboard: Settings > Environment variables > Add, tipo **Secret**, nome `MASTER_KEY`; ou
  - Linha de comando: `npx wrangler pages secret put MASTER_KEY` (convenção registrada no `wrangler.toml` do projeto).

- `SUPABASE_SERVICE_ROLE_KEY` segue FUTURA: nenhuma Function atual faz bypass de RLS (todas usam o token do próprio usuário).

- Salvar e executar o primeiro deploy. A integração Git do Cloudflare Pages roda o build automaticamente a cada push na `main`.

### 5.1 Caminho B — Deploy direto com wrangler (sem integração Git)

Alternativa quando não houver integração com o GitHub, ou para publicar imediatamente sem conectar repositório. Requer um token de API da Cloudflare com permissão **Cloudflare Pages: Edit** (criado em `dash.cloudflare.com` > ícone do usuário > **My Profile** > **API Tokens**).

```bash
# no terminal local, com o token apenas no ambiente (nunca commitado):
export CLOUDFLARE_API_TOKEN=...
npm run deploy                     # build completo + wrangler pages deploy
```

- O script `scripts/publicar_cloudflare.sh` faz o mesmo, com verificação prévia do token e mensagens de orientação.
- O projeto é criado no primeiro deploy com o nome `academia9` (definido no `wrangler.toml`); o endereço fica em `academia9.pages.dev`. Em contas com múltiplas contas/domínios, definir também `CLOUDFLARE_ACCOUNT_ID`.
- As variáveis `VITE_` e o `NODE_VERSION` continuam necessários: cadastrá-las no painel (Settings > Environment variables) ou usar `npx wrangler pages deploy` com um arquivo `.env` local — o wrangler envia as variáveis `VITE_` do ambiente no momento do build.

## 6. Passo 4 — Desenvolvimento local

```bash
npm install
cp .env.example .env
# preencher VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY com os valores do Supabase
npm run dev
```

- Build local completo: `npm run build`. É exatamente o comando que o Cloudflare executa: `typecheck`, `typecheck:functions` e `vite build`, nesta ordem.
- Testar as Functions localmente (opcional): `npm run cfdev` (build + `wrangler pages dev dist`) e abrir `/api/health` no navegador para validar a resposta.
- Validação rápida do ambiente: Dashboard carregando, navegação desktop e mobile funcionando e rotas placeholder exibindo a parte prevista.

## 7. Passo 5 — Fluxo de atualização

- Cada parte do roadmap é uma sequência de commits por etapa (uma parte pode gerar vários commits, um por sub-entrega).
- Deploy automático: todo push na `main` dispara build e publicação no Cloudflare Pages.
- Rotina recomendada a cada etapa:

  1. Alterar o código e rodar `npm run build` localmente (typechecks + build).
  2. Revisar o diff (nenhum segredo no que será commitado).
  3. Commit descritivo por etapa.
  4. Push na `main` e acompanhar o deploy no painel do Cloudflare.

- Se o build falhar no Cloudflare, a causa mais comum é o typecheck (o build inclui os dois) — corrigir localmente e repetir o fluxo.

## 8. Roteamento e arquivos de infraestrutura (public/)

- `_redirects`: regras de redirecionamento da SPA, já configuradas.
- `_headers`: cabeçalhos de segurança aplicados às respostas (ver SEGURANCA.md, seção 7).
- `_routes.json`: limita a invocação de Functions a `/api/*`, de modo que rotas estáticas não gerem invocação de Functions. Conforme a documentação oficial do Cloudflare Pages, esse arquivo controla quando as Functions são invocadas (listas `include`/`exclude`, com `exclude` tendo prioridade) e é gerado automaticamente quando existe um diretório de Functions (https://developers.cloudflare.com/pages/functions/routing/).
- Precedência: quando uma Function casa com a rota solicitada, regras de `_redirects` não são aplicadas a essa requisição — comportamento confirmado na documentação oficial do Cloudflare Pages (https://developers.cloudflare.com/pages/configuration/redirects/). Consequência prática: se uma rota `/api/...` precisar de redirect, isso deve ser feito na própria Function, não no `_redirects`.

## 9. Solução de problemas

| Sintoma                              | Causa provável                          | Ação                                                                  |
| ------------------------------------ | ---------------------------------------- | ---------------------------------------------------------------------- |
| Build falha no Cloudflare            | Typecheck falhou                         | Rodar `npm run build` local, corrigir os erros e repetir o push         |
| Página em branco após o deploy       | Variáveis `VITE_` ausentes no ambiente   | Conferir as variáveis no Cloudflare Pages e refazer o deploy            |
| `/api/health` responde 404           | `_routes.json` ou Function ausente       | Conferir `functions/api/health.ts` e o `include` do `_routes.json`      |
| Erro de versão do Node no build      | `NODE_VERSION` ausente ou incorreta      | Definir `NODE_VERSION = 22` no ambiente do Cloudflare Pages             |
| Supabase não responde no frontend    | URL ou anon key incorretas               | Revisar as credenciais no painel do Supabase e nos ambientes            |
| Cabeçalhos de segurança ausentes     | `_headers` não presente no build         | Conferir se `public/_headers` está no repositório e no deploy           |
| Importação falha ao salvar           | Migration `0007_materials.sql` não aplicada | Executar o SQL no SQL Editor do Supabase (supabase/migrations)       |
| Exercícios/progresso falham ao salvar | Migration `0008_exercicios.sql` não aplicada | Executar o SQL no SQL Editor do Supabase (supabase/migrations)    |
| Professor IA devolve 503/422         | `MASTER_KEY` ausente ou chave não cadastrada | Criar o Secret `MASTER_KEY` e cadastrar a chave do provedor no app |

## 10. Checklist pós-deploy (PROPOSTA)

- [ ] Login/cadastro funciona; visitante em rota privada é levado ao /login e o logout volta ao login.
- [ ] Dashboard carrega e a navegação funciona no desktop e no mobile.
- [ ] Rotas placeholder exibem a parte prevista e o 404 customizado funciona.
- [ ] `/api/health` responde corretamente.
- [ ] Cabeçalhos de segurança presentes na resposta HTTP.
- [ ] Variáveis do ambiente conferidas (Production e Preview) quando houver mudança.
- [ ] Migration `0007_materials.sql` aplicada no Supabase (a importação falha sem ela).
- [ ] Migrations `0008_exercicios.sql` e `0009_ia.sql` aplicadas (exercícios, progresso e Professor IA dependem delas).
- [ ] Criar um curso de teste, adicionar módulo e aula, abrir a aula no Leitor e registrar uma anotação.
- [ ] Importar um arquivo TXT e um PDF/DOCX e conferir a listagem na Biblioteca com busca.
- [ ] Marcar uma aula como concluída no Leitor e ver o progresso no Dashboard.
- [ ] Criar um exercício de múltipla escolha, responder e ver a correção automática.
- [ ] Cadastrar uma chave de IA e conversar com o Professor particular (com contexto de aula).
- [ ] Exclusões (curso, módulo, aula, material, anotação, exercício e conversa) sempre exibem confirmação.

## 11. Documentos relacionados

- ARQUITETURA.md — estrutura de diretórios, scripts npm e variáveis de ambiente.
- SEGURANCA.md — regras de segredos, RLS, criptografia e headers.
- ROADMAP.md — o que cada parte entregará a cada push.
