/**
 * Middleware das rotas /api/*: aplica cabeçalhos básicos de segurança às
 * respostas das Functions (o arquivo _headers do Cloudflare não é aplicado
 * a respostas geradas por Functions).
 */

const SECURITY_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

export const onRequest: PagesFunction = async (context) => {
  const response = await context.next();
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
