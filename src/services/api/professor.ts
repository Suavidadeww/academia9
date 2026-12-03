import type { MensagemIa, ProvedorIa } from "@/types/domain";
import { apiRequest } from "./client";
import { getSupabaseClient } from "@/services/supabase/client";

/**
 * Cliente das rotas de IA (Parte 7) nas Cloudflare Pages Functions:
 *   * POST /api/ia/chaves — cadastra/atualiza a chave do provedor
 *     (a Function cifra com AES-GCM + MASTER_KEY; o frontend nunca guarda
 *     nem reexibe a chave);
 *   * GET  /api/ia/chaves — metadados (qual provedor tem chave cadastrada);
 *   * DELETE /api/ia/chaves?provedor=... — remove a chave do provedor;
 *   * POST /api/ia/tutor — conversa com o professor IA, com o token de
 *     sessão do Supabase no cabeçalho Authorization (a Function verifica a
 *     identidade e lê a chave cifrada sob RLS).
 *
 * Nenhuma chave de IA trafega de volta ao navegador.
 */

/** Token de sessão do Supabase para autenticar as rotas de IA no servidor. */
async function tokenAtual(): Promise<string> {
  const { data } = await getSupabaseClient().auth.getSession();
  return data.session?.access_token ?? "";
}

async function comAutorizacao(): Promise<HeadersInit> {
  const token = await tokenAtual();
  if (!token) {
    throw new Error(
      "Sessão expirada — entre novamente para continuar.",
    );
  }
  return { Authorization: `Bearer ${token}` };
}

interface CorpoResposta {
  resposta?: string;
  provedores?: ProvedorIa[];
}

export interface StatusChavesIa {
  /** Provedores com chave cadastrada. */
  provedores: ProvedorIa[];
}

/** Metadados das chaves (nunca a chave em si). */
export async function statusChavesIa(): Promise<StatusChavesIa> {
  const corpo = await apiRequest<CorpoResposta>("/api/ia/chaves", {
    method: "GET",
    headers: await comAutorizacao(),
  });
  return { provedores: corpo.provedores ?? [] };
}

/** Cadastra ou substitui a chave de um provedor (cifrada no servidor). */
export async function salvarChaveIa(
  provider: ProvedorIa,
  chave: string,
): Promise<void> {
  await apiRequest<CorpoResposta>("/api/ia/chaves", {
    method: "POST",
    headers: await comAutorizacao(),
    body: JSON.stringify({ provider, chave }),
  });
}

export async function removerChaveIa(provider: ProvedorIa): Promise<void> {
  await apiRequest<CorpoResposta>(
    `/api/ia/chaves?provedor=${encodeURIComponent(provider)}`,
    { method: "DELETE", headers: await comAutorizacao() },
  );
}

export interface SolicitacaoTutoria {
  provider: ProvedorIa;
  /** Histórico recente da conversa (últimas mensagens, já com a nova pergunta). */
  mensagens: MensagemIa[];
  /** Contexto de estudo opcional: título da aula/material e conteúdo. */
  contexto?: { titulo: string; conteudoMd: string } | null;
}

/** Pede a resposta do professor IA (Function → Gemini/Groq). */
export async function conversarComProfessor(
  dados: SolicitacaoTutoria,
): Promise<string> {
  const corpo = await apiRequest<CorpoResposta>("/api/ia/tutor", {
    method: "POST",
    headers: await comAutorizacao(),
    body: JSON.stringify({
      provider: dados.provider,
      mensagens: dados.mensagens.slice(-12),
      contexto: dados.contexto,
    }),
  });
  return corpo.resposta ?? "";
}
