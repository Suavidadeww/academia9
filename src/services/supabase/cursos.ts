import type {
  AulaNaTrilha,
  CategorySlug,
  Course,
  CourseModule,
  CursoComTrilha,
  Lesson,
} from "@/types/domain";
import { comTraducao, comTraducaoMutacao, cliente } from "./erros";
import { mapaCategoriaId } from "./categorias";

/**
 * CRUD de cursos, módulos e aulas (Parte 4) contra as tabelas do Supabase,
 * sempre sob RLS: o banco só aceita linhas do próprio `auth.uid()`.
 *
 * Mapeamento de nomes: colunas snake_case do banco -> tipos camelCase de
 * src/types/domain.ts. A exclusão nesta parte é definitiva (com confirmação
 * na UI); a lixeira com exclusão lógica entra na Parte 10.
 */

interface LinhaCurso {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  categories: { slug: string }[] | null;
}

interface LinhaModulo {
  id: string;
  course_id: string;
  title: string;
  position: number;
}

interface LinhaAula {
  id: string;
  module_id: string;
  title: string;
  content_md: string;
  position: number;
}

const COLUNAS_CURSO = "id, title, description, created_at, updated_at, categories(slug)";
const COLUNAS_MODULO = "id, course_id, title, position";
const COLUNAS_AULA = "id, module_id, title, content_md, position";

function paraCurso(linha: LinhaCurso): Course {
  return {
    id: linha.id,
    title: linha.title,
    description: linha.description,
    category: (linha.categories?.[0]?.slug as CategorySlug | undefined) ?? null,
    createdAt: linha.created_at,
    updatedAt: linha.updated_at,
  };
}

function paraModulo(linha: LinhaModulo): CourseModule {
  return {
    id: linha.id,
    courseId: linha.course_id,
    title: linha.title,
    position: linha.position,
  };
}

function paraAula(linha: LinhaAula): Lesson {
  return {
    id: linha.id,
    moduleId: linha.module_id,
    title: linha.title,
    contentMd: linha.content_md,
    position: linha.position,
  };
}

/* ------------------------------------------------------------------ */
/* Cursos                                                              */
/* ------------------------------------------------------------------ */

export async function listarCursos(): Promise<Course[]> {
  const linhas = await comTraducao<LinhaCurso[]>(() =>
    cliente()
      .from("courses")
      .select(COLUNAS_CURSO)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
  );
  return linhas.map(paraCurso);
}

export interface DadosCurso {
  title: string;
  description: string | null;
  category: CategorySlug | null;
}

export async function criarCurso(dados: DadosCurso): Promise<Course> {
  const categorias = dados.category ? await mapaCategoriaId() : null;
  const categoriaId = categorias?.get(dados.category as CategorySlug) ?? null;

  const linha = await comTraducao<LinhaCurso>(
    () =>
      cliente()
        .from("courses")
        .insert({
          title: dados.title,
          description: dados.description,
          category_id: categoriaId,
        })
        .select(COLUNAS_CURSO)
        .single(),
  );
  return paraCurso(linha);
}

export async function atualizarCurso(
  id: string,
  dados: DadosCurso,
): Promise<void> {
  const categorias = dados.category ? await mapaCategoriaId() : null;
  const categoriaId = categorias?.get(dados.category as CategorySlug) ?? null;

  await comTraducaoMutacao(() =>
    cliente()
      .from("courses")
      .update({
        title: dados.title,
        description: dados.description,
        category_id: categoriaId,
      })
      .eq("id", id),
  );
}

/** Exclusão definitiva: módulos, aulas e notas vão junto (cascade no banco). */
export async function excluirCurso(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("courses").delete().eq("id", id),
  );
}

/* ------------------------------------------------------------------ */
/* Módulos                                                             */
/* ------------------------------------------------------------------ */

export async function listarModulosDoCurso(cursoId: string): Promise<CourseModule[]> {
  const linhas = await comTraducao<LinhaModulo[]>(() =>
    cliente()
      .from("modules")
      .select(COLUNAS_MODULO)
      .eq("course_id", cursoId)
      .is("deleted_at", null)
      .order("position", { ascending: true }),
  );
  return linhas.map(paraModulo);
}

export async function criarModulo(cursoId: string, title: string): Promise<CourseModule> {
  const existentes = await listarModulosDoCurso(cursoId);
  const proximaPosicao =
    existentes.reduce((max, modulo) => Math.max(max, modulo.position), 0) + 1;

  const linha = await comTraducao<LinhaModulo>(
    () =>
      cliente()
        .from("modules")
        .insert({ course_id: cursoId, title, position: proximaPosicao })
        .select(COLUNAS_MODULO)
        .single(),
  );
  return paraModulo(linha);
}

export async function atualizarModulo(id: string, title: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("modules").update({ title }).eq("id", id),
  );
}

export async function excluirModulo(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("modules").delete().eq("id", id),
  );
}

/* ------------------------------------------------------------------ */
/* Aulas                                                               */
/* ------------------------------------------------------------------ */

export async function listarAulasDoModulo(moduloId: string): Promise<Lesson[]> {
  const linhas = await comTraducao<LinhaAula[]>(() =>
    cliente()
      .from("lessons")
      .select(COLUNAS_AULA)
      .eq("module_id", moduloId)
      .is("deleted_at", null)
      .order("position", { ascending: true }),
  );
  return linhas.map(paraAula);
}

export interface DadosAula {
  title: string;
  contentMd: string;
}

export async function criarAula(moduloId: string, dados: DadosAula): Promise<Lesson> {
  const existentes = await listarAulasDoModulo(moduloId);
  const proximaPosicao =
    existentes.reduce((max, aula) => Math.max(max, aula.position), 0) + 1;

  const linha = await comTraducao<LinhaAula>(
    () =>
      cliente()
        .from("lessons")
        .insert({
          module_id: moduloId,
          title: dados.title,
          content_md: dados.contentMd,
          position: proximaPosicao,
        })
        .select(COLUNAS_AULA)
        .single(),
  );
  return paraAula(linha);
}

export async function atualizarAula(id: string, dados: DadosAula): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente()
      .from("lessons")
      .update({ title: dados.title, content_md: dados.contentMd })
      .eq("id", id),
  );
}

export async function excluirAula(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("lessons").delete().eq("id", id),
  );
}

/* ------------------------------------------------------------------ */
/* Acervo completo (cursos -> módulos -> aulas)                        */
/* ------------------------------------------------------------------ */

/**
 * Carrega a trilha completa de um curso (ou de todos, quando `cursoId` é
 * omitido) com 3 consultas no máximo. Usado por Meus cursos, Curso detalhe
 * e pelo Leitor (Parte 5) para navegação entre aulas.
 */
export async function carregarTrilha(cursoId?: string): Promise<CursoComTrilha[]> {
  const consultaCursos = cliente()
    .from("courses")
    .select(COLUNAS_CURSO)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  const linhasCursos = await comTraducao<LinhaCurso[]>(
    cursoId
      ? () => consultaCursos.eq("id", cursoId)
      : () => consultaCursos,
  );
  if (linhasCursos.length === 0) return [];

  const trilhas: CursoComTrilha[] = linhasCursos.map((linha) => ({
    curso: paraCurso(linha),
    modulos: [],
  }));
  const trilhaPorCurso = new Map<string, CursoComTrilha>(
    trilhas.map((trilha) => [trilha.curso.id, trilha]),
  );

  const cursosIds = trilhas.map((trilha) => trilha.curso.id);
  const linhasModulos = await comTraducao<LinhaModulo[]>(() =>
    cliente()
      .from("modules")
      .select(COLUNAS_MODULO)
      .in("course_id", cursosIds)
      .is("deleted_at", null)
      .order("position", { ascending: true }),
  );

  const moduloPorId = new Map<string, CourseModule & { aulas: Lesson[] }>();
  for (const linha of linhasModulos) {
    const modulo = { ...paraModulo(linha), aulas: [] as Lesson[] };
    moduloPorId.set(modulo.id, modulo);
    trilhaPorCurso.get(modulo.courseId)?.modulos.push(modulo);
  }

  const modulosIds = [...moduloPorId.keys()];
  if (modulosIds.length === 0) return trilhas;

  const linhasAulas = await comTraducao<LinhaAula[]>(() =>
    cliente()
      .from("lessons")
      .select(COLUNAS_AULA)
      .in("module_id", modulosIds)
      .is("deleted_at", null)
      .order("position", { ascending: true }),
  );
  for (const linha of linhasAulas) {
    moduloPorId.get(linha.module_id)?.aulas.push(paraAula(linha));
  }

  return trilhas;
}

/** Achata o acervo em uma sequência ordenada de aulas (navegação do Leitor). */
export function achatarTrilhas(trilhas: CursoComTrilha[]): AulaNaTrilha[] {
  const sequencia: AulaNaTrilha[] = [];
  for (const trilha of trilhas) {
    for (const modulo of trilha.modulos) {
      for (const aula of modulo.aulas) {
        sequencia.push({ aula, modulo, curso: trilha.curso });
      }
    }
  }
  return sequencia;
}
