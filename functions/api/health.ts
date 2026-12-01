/**
 * GET /api/health — verificação de disponibilidade da API.
 *
 * Nenhum segredo é lido aqui. As chaves do servidor (MASTER_KEY,
 * SUPABASE_SERVICE_ROLE_KEY) serão usadas apenas em Functions futuras,
 * através do objeto `env` tipado abaixo — a Cloudflare injeta os segredos
 * definidos no painel (ou via `npx wrangler pages secret put ...`).
 */

interface Env {
  /** Chave mestra para criptografia das chaves de IA (futura — Partes 7/10). */
  MASTER_KEY?: string;
  /** Acesso administrativo ao Supabase, somente server-side (futuro). */
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

export const onRequestGet: PagesFunction<Env> = async () => {
  return new Response(
    JSON.stringify({
      status: "ok",
      service: "academia9-api",
      time: new Date().toISOString(),
    }),
    { status: 200, headers: JSON_HEADERS },
  );
};
