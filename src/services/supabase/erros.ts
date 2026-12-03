import { getSupabaseClient } from "@/services/supabase/client";

/**
 * Tradução dos erros do Supabase (Auth e PostgREST) para PT-BR, usada pela
 * camada de serviços das Partes 4 e 5. As mensagens são acionáveis e nunca
 * expõem detalhes internos do banco ao usuário.
 */
export function traduzirErroBanco(origem: string): string {
  const m = origem.toLowerCase();

  // Sessão / RLS
  if (m.includes("row-level security") || m.includes("permission denied")) {
    return "Sessão expirada ou sem permissão — entre novamente para continuar.";
  }
  if (m.includes("jwt") || m.includes("token")) {
    return "Sessão expirada — entre novamente para continuar.";
  }

  // Violações de constraints conhecidas
  if (
    m.includes("courses_title_length") ||
    m.includes("modules_title_length") ||
    m.includes("lessons_title_length") ||
    m.includes("materials_title_length") ||
    m.includes("tutor_conversations_title_length")
  ) {
    return "O título deve ter entre 1 e 200 caracteres.";
  }
  if (m.includes("courses_description_length")) {
    return "A descrição deve ter no máximo 2000 caracteres.";
  }
  if (m.includes("materials_content_length")) {
    return "O conteúdo excede o limite de 500.000 caracteres.";
  }
  if (m.includes("materials_source_format_valid")) {
    return "Formato de arquivo não suportado.";
  }

  // Exercícios e progresso (Parte 6)
  if (m.includes("exercises_type_valid") || m.includes("tutor_messages_role_valid") || m.includes("ai_keys_provider_valid") || m.includes("tutor_conversations_provider_valid")) {
    return "Opção inválida para o registro — verifique o tipo e tente de novo.";
  }
  if (m.includes("exercises_question_length")) {
    return "O enunciado deve ter entre 1 e 10.000 caracteres.";
  }
  if (m.includes("exercises_answer_length") || m.includes("exercise_attempts_answer_length")) {
    return "A resposta excede o limite de 20.000 caracteres.";
  }
  if (m.includes("exercises_explanation_length")) {
    return "A explicação excede o limite de 20.000 caracteres.";
  }
  if (m.includes("exercises_options_multipla")) {
    return "A múltipla escolha precisa de 2 a 8 opções e de uma opção correta definida.";
  }
  if (m.includes("tutor_messages_content_length")) {
    return "A mensagem excede o limite de 100.000 caracteres.";
  }
  if (m.includes("lesson_progress_uma_linha_por_aula") || m.includes("ai_keys_uma_por_provedor")) {
    return "Registro duplicado — a informação já estava salva.";
  }

  // Erros genéricos
  if (m.includes("duplicate key")) {
    return "Já existe um registro idêntico — altere o que difere e tente de novo.";
  }
  if (m.includes("failed to fetch") || m.includes("network")) {
    return "Falha de conexão com o banco — verifique sua internet e tente novamente.";
  }
  return "Não foi possível concluir a operação no banco de dados. Tente novamente em instantes.";
}

interface RespostaMinima<T> {
  data: T | null;
  error: { message: string } | null;
}

/**
 * Executa uma consulta de leitura (select) e normaliza falhas em Error PT-BR.
 * Lança também quando nenhum registro é devolvido (ex.: `.single()` vazio).
 */
export async function comTraducao<T>(
  operacao: () => PromiseLike<RespostaMinima<T>>,
): Promise<T> {
  const { data, error } = await operacao();
  if (error) throw new Error(traduzirErroBanco(error.message));
  if (data === null) {
    throw new Error("Registro não encontrado no banco de dados.");
  }
  return data;
}

/**
 * Executa uma mutação (insert/update/delete sem retorno) e normaliza falhas
 * em Error PT-BR.
 */
export async function comTraducaoMutacao(
  operacao: () => PromiseLike<RespostaMinima<unknown>>,
): Promise<void> {
  const { error } = await operacao();
  if (error) throw new Error(traduzirErroBanco(error.message));
}

/** Cliente Supabase para as camadas de serviço. */
export function cliente() {
  return getSupabaseClient();
}
