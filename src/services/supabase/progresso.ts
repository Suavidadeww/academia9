import type { LessonProgress } from "@/types/domain";
import { comTraducao, comTraducaoMutacao, cliente } from "./erros";

/**
 * Progresso de estudo (Parte 6): marcação de aulas concluídas. Uma linha
 * por aula (unique user_id + lesson_id no banco) com RLS do dono.
 */

interface LinhaProgresso {
  lesson_id: string;
  completed_at: string;
}

const COLUNAS = "lesson_id, completed_at";

function paraProgresso(linha: LinhaProgresso): LessonProgress {
  return { lessonId: linha.lesson_id, completedAt: linha.completed_at };
}

/** Todas as aulas concluídas do usuário. */
export async function listarProgresso(): Promise<LessonProgress[]> {
  const linhas = await comTraducao<LinhaProgresso[]>(() =>
    cliente().from("lesson_progress").select(COLUNAS),
  );
  return linhas.map(paraProgresso);
}

/**
 * Marca a aula como concluída. Reexecutar é seguro: a restrição única
 * (user_id, lesson_id) evita duplicidade e o erro de chave duplicada é
 * tratado como sucesso (a aula já estava concluída).
 */
export async function marcarAulaConcluida(lessonId: string): Promise<void> {
  const { error } = await cliente()
    .from("lesson_progress")
    .upsert({ lesson_id: lessonId }, { onConflict: "user_id,lesson_id" });
  if (error && !error.message.toLowerCase().includes("duplicate key")) {
    throw new Error(erroAmigavel(error.message));
  }
}

/** Remove a marcação de conclusão da aula (se existir). */
export async function desmarcarAulaConcluida(lessonId: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("lesson_progress").delete().eq("lesson_id", lessonId),
  );
}

function erroAmigavel(mensagem: string): string {
  return mensagem.includes("row-level security") || mensagem.includes("permission denied")
    ? "Sessão expirada ou sem permissão — entre novamente para continuar."
    : "Não foi possível atualizar o progresso da aula. Tente novamente em instantes.";
}
