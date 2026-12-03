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
