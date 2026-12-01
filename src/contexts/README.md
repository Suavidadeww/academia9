# Contexts

Contextos React do aplicativo serão criados aqui a partir das próximas partes:

- **Parte 3** — `SessaoContext`: estado de autenticação (Supabase Auth) e
  proteção de rotas.
- **Partes seguintes** — preferências do usuário, progresso de estudo.

Convenções:

- Um contexto por arquivo, com provider e hook dedicados (ex.: `useSessao`).
- Contextos não armazenam segredos nem acessam APIs de IA diretamente.
- Sem código morto: enquanto uma parte não começa, a pasta fica reservada.
