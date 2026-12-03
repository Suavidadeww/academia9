import type { Note } from "@/types/domain";
import { comTraducao, comTraducaoMutacao, cliente } from "./erros";

/**
 * Anotações pessoais (Parte 5): notas livres ou vinculadas a uma aula.
 * A consulta embute o contexto da aula (título, módulo e curso) para exibir
 * de onde cada nota veio — aproveitando as FKs já criadas no banco.
 */

/** Contexto da aula vinculada (nulo para notas livres). */
export interface ContextoAula {
  lessonTitle: string;
  moduleTitle: string | null;
  courseTitle: string | null;
}

export interface NotaComContexto extends Note {
  contexto: ContextoAula | null;
}

interface LinhaNota {
  id: string;
  lesson_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
  // O PostgREST devolve recursos embutidos como ARRAYS:
  // lessons[0].modules[0].courses[0], ou nulo quando lesson_id é nulo.
  lessons: {
    title: string;
    modules: { title: string; courses: { title: string }[] }[] | null;
  }[] | null;
}

const CONTEXTO = "lessons(title, modules(title, courses(title)))";

function paraNota(linha: LinhaNota): NotaComContexto {
  const aula = linha.lessons?.[0] ?? null;
  const modulo = aula?.modules?.[0] ?? null;
  return {
    id: linha.id,
    lessonId: linha.lesson_id,
    body: linha.body,
    createdAt: linha.created_at,
    updatedAt: linha.updated_at,
    contexto: aula
      ? {
          lessonTitle: aula.title,
          moduleTitle: modulo?.title ?? null,
          courseTitle: modulo?.courses?.[0]?.title ?? null,
        }
      : null,
  };
}

export async function listarAnotacoes(lessonId?: string): Promise<NotaComContexto[]> {
  const base = cliente()
    .from("notes")
    .select(`id, lesson_id, body, created_at, updated_at, ${CONTEXTO}`)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  const linhas = await comTraducao<LinhaNota[]>(
    lessonId ? () => base.eq("lesson_id", lessonId) : () => base,
  );
  return linhas.map(paraNota);
}

export interface DadosAnotacao {
  lessonId: string | null;
  body: string;
}

export async function criarAnotacao(dados: DadosAnotacao): Promise<NotaComContexto> {
  const linha = await comTraducao<LinhaNota>(
    () =>
      cliente()
        .from("notes")
        .insert({ lesson_id: dados.lessonId, body: dados.body })
        .select(`id, lesson_id, body, created_at, updated_at, ${CONTEXTO}`)
        .single(),
  );
  return paraNota(linha);
}

export async function atualizarAnotacao(id: string, body: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("notes").update({ body }).eq("id", id),
  );
}

export async function excluirAnotacao(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("notes").delete().eq("id", id),
  );
}
