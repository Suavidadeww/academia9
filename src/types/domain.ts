/**
 * Contratos do domínio da ACADEMIA 9, conforme a estrutura definida na
 * Parte 1: Curso > Categoria > Módulos > Aulas > Conteúdo escrito >
 * Anotações > Exercícios > Conclusão.
 *
 * Os tipos são o contrato compartilhado entre frontend e (futuramente)
 * Functions; a persistência correspondente será implementada no Supabase
 * a partir da Parte 2. Esta camada não contém lógica.
 */

export type CategorySlug =
  | "gerencia"
  | "encarregado"
  | "supervisao"
  | "lideranca"
  | "gestao-comercial"
  | "gestao-estoque"
  | "recursos-humanos"
  | "comunicacao"
  | "gestao-pessoas"
  | "desenvolvimento-profissional";

export const CATEGORY_LABELS: Record<CategorySlug, string> = {
  gerencia: "Gerência",
  encarregado: "Encarregado",
  supervisao: "Supervisão",
  lideranca: "Liderança",
  "gestao-comercial": "Gestão comercial",
  "gestao-estoque": "Gestão de estoque",
  "recursos-humanos": "Recursos humanos",
  comunicacao: "Comunicação",
  "gestao-pessoas": "Gestão de pessoas",
  "desenvolvimento-profissional": "Desenvolvimento profissional",
};

export interface Course {
  id: string;
  title: string;
  description: string | null;
  category: CategorySlug | null;
  createdAt: string;
  updatedAt: string;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  position: number;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  /** Conteúdo escrito da aula, em Markdown. */
  contentMd: string;
  position: number;
}

export interface Note {
  id: string;
  lessonId: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
}

/** Formatos aceitos na importação de materiais (Parte 4). */
export type MaterialFormat = "pdf" | "docx" | "txt" | "md";

export interface Material {
  id: string;
  title: string;
  /** Formato de origem do arquivo importado. */
  format: MaterialFormat;
  /** Tamanho do arquivo original, em bytes (informativo). */
  sizeBytes: number;
  /** Texto extraído do arquivo, pronto para leitura/estudo. */
  contentMd: string;
  createdAt: string;
  updatedAt: string;
}

/** Aula com a trilha completa de contexto (curso e módulo — Leitor, Parte 5). */
export interface AulaNaTrilha {
  aula: Lesson;
  modulo: CourseModule;
  curso: Course;
}

/** Estrutura aninhada usada pelas páginas de cursos e pelo Leitor. */
export interface CursoComTrilha {
  curso: Course;
  modulos: (CourseModule & { aulas: Lesson[] })[];
}

/* ------------------------------------------------------------------ */
/* Parte 6 — Exercícios, avaliações e progresso                        */
/* ------------------------------------------------------------------ */

/** Tipos de exercício suportados (Parte 6). */
export type ExerciseType = "multipla_escolha" | "dissertativa";

export interface Exercise {
  id: string;
  lessonId: string;
  type: ExerciseType;
  /** Enunciado do exercício, em Markdown. */
  questionMd: string;
  /** Opções da múltipla escolha (nulo nas dissertativas). */
  options: string[] | null;
  /** Índice da opção correta (nulo nas dissertativas). */
  correctOption: number | null;
  /** Resposta esperada da dissertativa (nulo nas de múltipla escolha). */
  answerMd: string | null;
  /** Explicação opcional apresentada após responder. */
  explanationMd: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExerciseAttempt {
  id: string;
  exerciseId: string;
  /** Opção selecionada nas de múltipla escolha. */
  selectedOption: number | null;
  /** Resposta escrita nas dissertativas. */
  answerMd: string | null;
  /** Resultado da correção (automática ou autoavaliação). */
  correct: boolean;
  createdAt: string;
}

/** Marcação de aula concluída (uma linha por aula, Parte 6). */
export interface LessonProgress {
  lessonId: string;
  completedAt: string;
}

/** Contagem de tentativas por exercício (resumo da página de exercícios). */
export interface ExercicioComResultado extends Exercise {
  tentativas: number;
  acertos: number;
  ultimaCorreta: boolean | null;
}

/* ------------------------------------------------------------------ */
/* Parte 7 — Professor particular com IA                               */
/* ------------------------------------------------------------------ */

/** Provedores de IA suportados (Gemini e Groq). */
export type ProvedorIa = "gemini" | "groq";

export interface TutorConversation {
  id: string;
  title: string;
  provider: ProvedorIa;
  /** Contexto opcional: aula do acervo. */
  lessonId: string | null;
  /** Contexto opcional: material da Biblioteca. */
  materialId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TutorMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

/** Papel de uma mensagem enviada à API de IA (Parte 7). */
export interface MensagemIa {
  role: "user" | "assistant";
  content: string;
}
