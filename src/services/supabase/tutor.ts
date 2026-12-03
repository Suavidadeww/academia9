import type { ProvedorIa, TutorConversation, TutorMessage } from "@/types/domain";
import { comTraducao, comTraducaoMutacao, cliente } from "./erros";

/**
 * Conversas do Professor particular IA (Parte 7): persistência das conversas
 * e mensagens no Supabase sob RLS do dono. A CHAMADA À IA acontece na
 * Cloudflare Function (/api/ia/tutor) — a chave nunca passa pelo frontend
 * depois do cadastro.
 */

interface LinhaConversa {
  id: string;
  title: string;
  provider: string;
  lesson_id: string | null;
  material_id: string | null;
  created_at: string;
  updated_at: string;
}

interface LinhaMensagem {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: string;
}

const COLUNAS_CONVERSA =
  "id, title, provider, lesson_id, material_id, created_at, updated_at";
const COLUNAS_MENSAGEM = "id, conversation_id, role, content, created_at";

function paraConversa(linha: LinhaConversa): TutorConversation {
  return {
    id: linha.id,
    title: linha.title,
    provider: linha.provider as ProvedorIa,
    lessonId: linha.lesson_id,
    materialId: linha.material_id,
    createdAt: linha.created_at,
    updatedAt: linha.updated_at,
  };
}

function paraMensagem(linha: LinhaMensagem): TutorMessage {
  return {
    id: linha.id,
    conversationId: linha.conversation_id,
    role: linha.role === "assistant" ? "assistant" : "user",
    content: linha.content,
    createdAt: linha.created_at,
  };
}

/** Conversas do histórico, mais recentes primeiro. */
export async function listarConversas(): Promise<TutorConversation[]> {
  const linhas = await comTraducao<LinhaConversa[]>(() =>
    cliente()
      .from("tutor_conversations")
      .select(COLUNAS_CONVERSA)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
  );
  return linhas.map(paraConversa);
}

export interface DadosConversa {
  title: string;
  provider: ProvedorIa;
  lessonId: string | null;
  materialId: string | null;
}

export async function criarConversa(dados: DadosConversa): Promise<TutorConversation> {
  const linha = await comTraducao<LinhaConversa>(
    () =>
      cliente()
        .from("tutor_conversations")
        .insert({
          title: dados.title,
          provider: dados.provider,
          lesson_id: dados.lessonId,
          material_id: dados.materialId,
        })
        .select(COLUNAS_CONVERSA)
        .single(),
  );
  return paraConversa(linha);
}

/** Renomeia a conversa (updated_at é mantido pelo trigger do banco). */
export async function renomearConversa(id: string, title: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("tutor_conversations").update({ title }).eq("id", id),
  );
}

export async function excluirConversa(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("tutor_conversations").delete().eq("id", id),
  );
}

/** Mensagens de uma conversa, na ordem cronológica. */
export async function listarMensagens(conversationId: string): Promise<TutorMessage[]> {
  const linhas = await comTraducao<LinhaMensagem[]>(() =>
    cliente()
      .from("tutor_messages")
      .select(COLUNAS_MENSAGEM)
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true }),
  );
  return linhas.map(paraMensagem);
}

export async function salvarMensagem(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
): Promise<TutorMessage> {
  const linha = await comTraducao<LinhaMensagem>(
    () =>
      cliente()
        .from("tutor_messages")
        .insert({ conversation_id: conversationId, role, content })
        .select(COLUNAS_MENSAGEM)
        .single(),
  );
  return paraMensagem(linha);
}
