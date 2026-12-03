import type {
  Exercise,
  ExerciseAttempt,
  ExercicioComResultado,
  ExerciseType,
} from "@/types/domain";
import { comTraducao, comTraducaoMutacao, cliente } from "./erros";

/**
 * Exercícios e tentativas (Parte 6): atividades vinculadas a aulas, com
 * correção automática (múltipla escolha) ou autoavaliação comparando com a
 * resposta esperada (dissertativa). Todo o acesso é sob RLS do dono.
 */

interface LinhaExercicio {
  id: string;
  lesson_id: string;
  exercise_type: string;
  question_md: string;
  options: string[] | null;
  correct_option: number | null;
  answer_md: string | null;
  explanation_md: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

interface LinhaTentativa {
  id: string;
  exercise_id: string;
  selected_option: number | null;
  answer_md: string | null;
  correct: boolean;
  created_at: string;
}

const COLUNAS_EXERCICIO =
  "id, lesson_id, exercise_type, question_md, options, correct_option, answer_md, explanation_md, position, created_at, updated_at";
const COLUNAS_TENTATIVA =
  "id, exercise_id, selected_option, answer_md, correct, created_at";

function paraExercicio(linha: LinhaExercicio): Exercise {
  return {
    id: linha.id,
    lessonId: linha.lesson_id,
    type: linha.exercise_type as ExerciseType,
    questionMd: linha.question_md,
    options: Array.isArray(linha.options) ? linha.options : null,
    correctOption: linha.correct_option,
    answerMd: linha.answer_md,
    explanationMd: linha.explanation_md,
    position: linha.position,
    createdAt: linha.created_at,
    updatedAt: linha.updated_at,
  };
}

function paraTentativa(linha: LinhaTentativa): ExerciseAttempt {
  return {
    id: linha.id,
    exerciseId: linha.exercise_id,
    selectedOption: linha.selected_option,
    answerMd: linha.answer_md,
    correct: linha.correct,
    createdAt: linha.created_at,
  };
}

/** Todos os exercícios do usuário, mais recentes primeiro. */
export async function listarExercicios(): Promise<Exercise[]> {
  const linhas = await comTraducao<LinhaExercicio[]>(() =>
    cliente()
      .from("exercises")
      .select(COLUNAS_EXERCICIO)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
  );
  return linhas.map(paraExercicio);
}

/** Tentativas do usuário, mais recentes primeiro. */
export async function listarTentativas(): Promise<ExerciseAttempt[]> {
  const linhas = await comTraducao<LinhaTentativa[]>(() =>
    cliente()
      .from("exercise_attempts")
      .select(COLUNAS_TENTATIVA)
      .order("created_at", { ascending: false }),
  );
  return linhas.map(paraTentativa);
}

export interface DadosExercicio {
  lessonId: string;
  type: ExerciseType;
  questionMd: string;
  options: string[] | null;
  correctOption: number | null;
  answerMd: string | null;
  explanationMd: string | null;
}

/** Cria um exercício (o position segue a ordem de criação). */
export async function criarExercicio(dados: DadosExercicio): Promise<Exercise> {
  const { data: ultima } = await cliente()
    .from("exercises")
    .select("position")
    .eq("lesson_id", dados.lessonId)
    .order("position", { ascending: false })
    .limit(1);

  const proximaPosicao = (ultima?.[0]?.position ?? -1) + 1;

  const linha = await comTraducao<LinhaExercicio>(
    () =>
      cliente()
        .from("exercises")
        .insert({
          lesson_id: dados.lessonId,
          exercise_type: dados.type,
          question_md: dados.questionMd,
          options: dados.options,
          correct_option: dados.correctOption,
          answer_md: dados.answerMd,
          explanation_md: dados.explanationMd,
          position: proximaPosicao,
        })
        .select(COLUNAS_EXERCICIO)
        .single(),
  );
  return paraExercicio(linha);
}

export interface EdicaoExercicio {
  questionMd: string;
  options: string[] | null;
  correctOption: number | null;
  answerMd: string | null;
  explanationMd: string | null;
}

/** Edita o conteúdo de um exercício (o tipo e o vínculo ficam fixos). */
export async function atualizarExercicio(
  id: string,
  dados: EdicaoExercicio,
): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente()
      .from("exercises")
      .update({
        question_md: dados.questionMd,
        options: dados.options,
        correct_option: dados.correctOption,
        answer_md: dados.answerMd,
        explanation_md: dados.explanationMd,
      })
      .eq("id", id),
  );
}

/** Exclusão definitiva do exercício (a lixeira com restauração é da Parte 10). */
export async function excluirExercicio(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("exercises").delete().eq("id", id),
  );
}

export interface DadosTentativa {
  exerciseId: string;
  selectedOption: number | null;
  answerMd: string | null;
  correct: boolean;
}

/** Registra uma tentativa já corrigida. */
export async function registrarTentativa(dados: DadosTentativa): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("exercise_attempts").insert({
      exercise_id: dados.exerciseId,
      selected_option: dados.selectedOption,
      answer_md: dados.answerMd,
      correct: dados.correct,
    }),
  );
}

/**
 * Resumo por exercício (tentativas, acertos e resultado da última tentativa),
 * agregado no cliente a partir das tentativas — volume de dados modesto
 * (plataforma single user) e consulta única.
 */
export async function resumoPorExercicio(): Promise<
  Map<string, Omit<ExercicioComResultado, keyof Exercise>>
> {
  const tentativas = await listarTentativas();

  const resumo = new Map<
    string,
    { tentativas: number; acertos: number; ultimaCorreta: boolean | null }
  >();
  // `listarTentativas` já vem do mais recente para o mais antigo:
  // a primeira ocorrência de cada exercício é a última tentativa.
  for (const tentativa of tentativas) {
    const atual = resumo.get(tentativa.exerciseId);
    if (atual) {
      atual.tentativas += 1;
      if (tentativa.correct) atual.acertos += 1;
    } else {
      resumo.set(tentativa.exerciseId, {
        tentativas: 1,
        acertos: tentativa.correct ? 1 : 0,
        ultimaCorreta: tentativa.correct,
      });
    }
  }
  return resumo;
}
