/**
 * Gestão das chaves de IA (Parte 7) — antecipação mínima da Parte 10.
 *
 * POST   /api/ia/chaves  { provider, chave } — cifra com AES-GCM + MASTER_KEY
 *                        e salva/atualiza via PostgREST com o token do
 *                        próprio usuário (RLS). A chave em texto puro é
 *                        descartada assim que cifrada e nunca é logada.
 * GET    /api/ia/chaves  — metadados: quais provedores têm chave cadastrada.
 *                        NUNCA devolve a chave nem qualquer fragmento dela.
 * DELETE /api/ia/chaves?provedor=gemini|groq — remove a chave do provedor.
 *
 * Identidade: cabeçalho Authorization: Bearer <token Supabase>, validado em
 * /auth/v1/user. O acesso ao banco usa o MESMO token (PostgREST + RLS): a
 * Function nunca bypassa as políticas do dono.
 */

import { cifrarChave, masterKeyOuErro } from "./crypto";
import {
  corpoJson,
  excedeuRateLimit,
  respostaErro,
  respostaJson,
  verificarUsuario,
  type EnvironmentIa,
} from "./comum";

type EnvFunction = EnvironmentIa;

/** Extrai o token Bearer da requisição (para repassar ao PostgREST/RLS). */
function tokenDaRequisicao(request: Request): string {
  const authorization = request.headers.get("Authorization") ?? "";
  return /^bearer\s+/i.test(authorization)
    ? authorization.replace(/^bearer\s+/i, "").trim()
    : "";
}

/** Executa PostgREST autenticado com o token do usuário (RLS ativa). */
async function postgrest(
  env: EnvFunction,
  token: string,
  caminho: string,
  init?: RequestInit,
): Promise<Response> {
  return fetch(`${env.SUPABASE_URL}/rest/v1${caminho}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_ANON_KEY ?? "",
      Authorization: `Bearer ${token}`,
      ...init?.headers,
    },
  });
}

function provedorValido(valor: unknown): valor is "gemini" | "groq" {
  return valor === "gemini" || valor === "groq";
}

export const onRequestPost: PagesFunction<EnvFunction> = async ({
  request,
  env,
}) => {
  const usuario = await verificarUsuario(request, env);
  if (!usuario) return respostaErro(401, "Sessão inválida — entre novamente.");
  if (excedeuRateLimit(`chaves:${usuario.id}`)) {
    return respostaErro(
      429,
      "Muitas tentativas em sequência — aguarde um minuto.",
    );
  }

  let masterKey: string;
  try {
    masterKey = masterKeyOuErro(env.MASTER_KEY);
  } catch {
    return respostaErro(
      503,
      "Servidor sem MASTER_KEY configurada — defina o segredo MASTER_KEY na Cloudflare Pages (ver docs/DEPLOY.md).",
    );
  }

  let corpo: Record<string, unknown>;
  try {
    corpo = await corpoJson(request);
  } catch (falha) {
    const motivo = falha instanceof Error ? falha.message : "";
    return respostaErro(
      400,
      motivo === "payload_grande"
        ? "Carga maior que o permitido."
        : "Corpo da requisição inválido.",
    );
  }

  if (!provedorValido(corpo.provider)) {
    return respostaErro(400, "Provedor inválido — use gemini ou groq.");
  }
  const chave = typeof corpo.chave === "string" ? corpo.chave.trim() : "";
  if (chave.length < 8 || chave.length > 256) {
    return respostaErro(400, "A chave deve ter entre 8 e 256 caracteres.");
  }

  const { cipherB64, ivB64 } = await cifrarChave(chave, masterKey);
  // A variável `chave` sai de escopo aqui; nada em texto puro é logado.

  const upsert = await postgrest(env, tokenDaRequisicao(request), "/ai_keys", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      provider: corpo.provider,
      cipher_b64: cipherB64,
      iv_b64: ivB64,
      // Enviado explicitamente para satisfazer o unique (user_id, provider);
      // a RLS ainda exige user_id = auth.uid() para aceitar a linha.
      user_id: usuario.id,
    }),
  });

  if (!upsert.ok) {
    return respostaErro(502, "Não foi possível salvar a chave no banco.");
  }
  return respostaJson({ salvo: true, provedor: corpo.provider });
};

export const onRequestGet: PagesFunction<EnvFunction> = async ({
  request,
  env,
}) => {
  const usuario = await verificarUsuario(request, env);
  if (!usuario) return respostaErro(401, "Sessão inválida — entre novamente.");

  const consulta = await postgrest(
    env,
    tokenDaRequisicao(request),
    "/ai_keys?select=provider",
  );
  if (!consulta.ok) {
    return respostaErro(502, "Não foi possível consultar as chaves.");
  }
  const linhas = (await consulta.json()) as { provider: string }[];
  return respostaJson({
    provedores: linhas.map((linha) => linha.provider),
  });
};

export const onRequestDelete: PagesFunction<EnvFunction> = async ({
  request,
  env,
}) => {
  const usuario = await verificarUsuario(request, env);
  if (!usuario) return respostaErro(401, "Sessão inválida — entre novamente.");

  const url = new URL(request.url);
  const provedor = url.searchParams.get("provedor") ?? "";
  if (!provedorValido(provedor)) {
    return respostaErro(400, "Provedor inválido — use gemini ou groq.");
  }

  const exclusao = await postgrest(
    env,
    tokenDaRequisicao(request),
    `/ai_keys?user_id=eq.${encodeURIComponent(usuario.id)}&provider=eq.${provedor}`,
    { method: "DELETE" },
  );
  if (!exclusao.ok) {
    return respostaErro(502, "Não foi possível remover a chave.");
  }
  return respostaJson({ removido: true, provedor });
};
