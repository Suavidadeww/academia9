# Contexts

Contextos React do aplicativo:

- **`SessaoContext.tsx` (Parte 3)** — estado de autenticação (Supabase Auth):
  usuário da sessão, status derivado (`verificando`, `nao_configurado`,
  `autenticado`, `visitante`) e operações `entrar`, `cadastrar` e `sair`.
  Hook dedicado: `useSessao`. Consumido por `RequireAuth` (rotas protegidas),
  pela `LoginPage` e pelo rodapé do `AppLayout`.
- **Partes seguintes** — preferências do usuário, progresso de estudo.

Convenções:

- Um contexto por arquivo, com provider e hook dedicados (ex.: `useSessao`).
- Contextos não armazenam segredos nem acessam APIs de IA diretamente.
- Sem código morto: enquanto uma parte não começa, a pasta fica reservada.
