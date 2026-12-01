# Integrations

Clientes de integrações externas do ACADEMIA 9 serão implementados aqui:

- **Parte 7+** — clientes Google Gemini API e Groq API. As chamadas passam
  pelas Cloudflare Pages Functions (`/api/ai/*`), nunca direto do navegador,
  para que a chave do usuário seja descriptografada em memória com
  `MASTER_KEY` e nunca apareça no frontend ou em logs.
- **Parte 4** — extração de texto de PDF/DOCX para importação de materiais.

Convenções:

- Nenhuma chave de API em código, em variável `VITE_` ou no repositório.
- Toda integração tem tratamento de erro, timeout e limite de tamanho.
- Sem código morto: enquanto uma parte não começa, a pasta fica reservada.
