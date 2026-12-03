import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  BookOpenText,
  ChevronRight,
  FileText,
  FolderPlus,
  Pencil,
  Plus,
} from "lucide-react";
import { AulaFormDialog, ModuloFormDialog } from "@/components/cursos/AulaFormDialog";
import { CursoFormDialog } from "@/components/cursos/CursoFormDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { listarCategorias, type Categoria } from "@/services/supabase/categorias";
import {
  atualizarAula,
  atualizarCurso,
  atualizarModulo,
  carregarTrilha,
  criarAula,
  criarModulo,
  excluirAula,
  excluirCurso,
  excluirModulo,
} from "@/services/supabase/cursos";
import { CATEGORY_LABELS, type CategorySlug, type CursoComTrilha, type Lesson } from "@/types/domain";

/**
 * Detalhe do curso (Parte 4): gestão de módulos e aulas com confirmação
 * antes de excluir. Cada aula também abre no Leitor (Parte 5).
 */

type AlvoExclusao =
  | { tipo: "curso" }
  | { tipo: "modulo"; id: string; titulo: string; aulas: number }
  | { tipo: "aula"; id: string; titulo: string };

export function CursoDetalhePage() {
  const { cursoId } = useParams<{ cursoId: string }>();
  const navegar = useNavigate();

  const [trilha, setTrilha] = useState<CursoComTrilha | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [editarCurso, setEditarCurso] = useState(false);
  const [salvandoCurso, setSalvandoCurso] = useState(false);
  const [erroCurso, setErroCurso] = useState<string | null>(null);

  const [dialogoModulo, setDialogoModulo] = useState<{ aberto: boolean; id: string | null; titulo: string }>({
    aberto: false,
    id: null,
    titulo: "",
  });
  const [dialogoAula, setDialogoAula] = useState<{ aberto: boolean; aula: Lesson | null; moduloId: string }>({
    aberto: false,
    aula: null,
    moduloId: "",
  });
  const [alvoExclusao, setAlvoExclusao] = useState<AlvoExclusao | null>(null);
  const [executando, setExecutando] = useState(false);

  const carregar = useCallback(async () => {
    if (!cursoId) return;
    setCarregando(true);
    setErro(null);
    try {
      const [trilhas, categoriasCarregadas] = await Promise.all([
        carregarTrilha(cursoId),
        listarCategorias(),
      ]);
      if (trilhas.length === 0) {
        setErro("Curso não encontrado — ele pode ter sido excluído.");
        setTrilha(null);
      } else {
        setTrilha(trilhas[0]);
        setCategorias(categoriasCarregadas);
      }
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao carregar o curso.");
    } finally {
      setCarregando(false);
    }
  }, [cursoId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (carregando) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
        <Spinner />
        Carregando curso...
      </div>
    );
  }

  if (erro && !trilha) {
    return (
      <div className="animate-rise space-y-6">
        <Card className="border-red-500/40 p-5">
          <p className="text-sm text-red-400">{erro}</p>
          <Link to="/cursos" className="mt-3 inline-flex text-sm text-primary-lume hover:text-primary">
            Voltar para Meus cursos
          </Link>
        </Card>
      </div>
    );
  }

  if (!trilha) return null;
  const { curso, modulos } = trilha;

  /* ---------------------------------------------------------------- */
  /* Ações                                                             */
  /* ---------------------------------------------------------------- */

  const salvarCurso = async (dados: { title: string; description: string | null; category: CategorySlug | null }) => {
    setSalvandoCurso(true);
    setErroCurso(null);
    try {
      await atualizarCurso(curso.id, dados);
      setEditarCurso(false);
      await carregar();
    } catch (falha) {
      setErroCurso(falha instanceof Error ? falha.message : "Falha ao salvar o curso.");
    } finally {
      setSalvandoCurso(false);
    }
  };

  const salvarModulo = async (titulo: string) => {
    try {
      if (dialogoModulo.id) {
        await atualizarModulo(dialogoModulo.id, titulo);
      } else {
        await criarModulo(curso.id, titulo);
      }
      setDialogoModulo({ aberto: false, id: null, titulo: "" });
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao salvar o módulo.");
    }
  };

  const salvarAula = async (dados: { title: string; contentMd: string }) => {
    try {
      if (dialogoAula.aula) {
        await atualizarAula(dialogoAula.aula.id, dados);
      } else {
        await criarAula(dialogoAula.moduloId, dados);
      }
      setDialogoAula({ aberto: false, aula: null, moduloId: "" });
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao salvar a aula.");
    }
  };

  const executarExclusao = async () => {
    if (!alvoExclusao) return;
    setExecutando(true);
    try {
      if (alvoExclusao.tipo === "curso") {
        await excluirCurso(curso.id);
        navegar("/cursos");
        return;
      }
      if (alvoExclusao.tipo === "modulo") {
        await excluirModulo(alvoExclusao.id);
      } else {
        await excluirAula(alvoExclusao.id);
      }
      setAlvoExclusao(null);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao excluir.");
    } finally {
      setExecutando(false);
    }
  };

  const mensagemExclusao = (() => {
    if (!alvoExclusao) return "";
    if (alvoExclusao.tipo === "curso") {
      return `Excluir "${curso.title}" remove definitivamente o curso, seus módulos, aulas e as anotações vinculadas. Esta ação não pode ser desfeita.`;
    }
    if (alvoExclusao.tipo === "modulo") {
      return `Excluir o módulo "${alvoExclusao.titulo}" remove também suas ${alvoExclusao.aulas} aula${alvoExclusao.aulas === 1 ? "" : "s"} e as anotações vinculadas a elas. Esta ação não pode ser desfeita.`;
    }
    return `Excluir a aula "${alvoExclusao.titulo}" remove também as anotações vinculadas a ela. Esta ação não pode ser desfeita.`;
  })();

  /* ---------------------------------------------------------------- */
  /* Renderização                                                      */
  /* ---------------------------------------------------------------- */

  return (
    <div className="animate-rise space-y-6">
      <nav className="flex items-center gap-1.5 text-xs text-fg-muted">
        <Link to="/cursos" className="inline-flex items-center gap-1 hover:text-fg">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Meus cursos
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <span className="truncate text-fg">{curso.title}</span>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-fg sm:text-2xl">{curso.title}</h1>
            {curso.category && (
              <Badge variant="primary">
                {CATEGORY_LABELS[curso.category as CategorySlug] ?? curso.category}
              </Badge>
            )}
          </div>
          {curso.description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-muted">{curso.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setErroCurso(null);
              setEditarCurso(true);
            }}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            Editar curso
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-400 hover:text-red-300"
            onClick={() => setAlvoExclusao({ tipo: "curso" })}
          >
            Excluir
          </Button>
        </div>
      </header>

      {erro && (
        <Card className="border-red-500/40 p-4">
          <p className="text-sm text-red-400">{erro}</p>
        </Card>
      )}

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-fg">
          Módulos <span className="text-fg-muted">({modulos.length})</span>
        </h2>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setDialogoModulo({ aberto: true, id: null, titulo: "" })}
        >
          <FolderPlus className="size-4" aria-hidden="true" />
          Novo módulo
        </Button>
      </div>

      {modulos.length === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title="Curso sem módulos"
          description="Módulos organizam as aulas em blocos de conteúdo. Crie o primeiro módulo para começar."
        >
          <Button onClick={() => setDialogoModulo({ aberto: true, id: null, titulo: "" })}>
            <Plus className="size-4" aria-hidden="true" />
            Criar módulo
          </Button>
        </EmptyState>
      ) : (
        <ul className="space-y-5">
          {modulos.map((modulo) => (
            <li key={modulo.id}>
              <Card className="overflow-hidden">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg-elev/50 px-5 py-3.5">
                  <h3 className="text-sm font-semibold text-fg">
                    <span className="mr-2 inline-flex size-6 items-center justify-center rounded-md border border-line-primary bg-primary/10 text-xs font-bold text-primary-lume">
                      {modulo.position}
                    </span>
                    {modulo.title}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDialogoModulo({ aberto: true, id: modulo.id, titulo: modulo.title })}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300"
                      onClick={() =>
                        setAlvoExclusao({ tipo: "modulo", id: modulo.id, titulo: modulo.title, aulas: modulo.aulas.length })
                      }
                    >
                      Excluir
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDialogoAula({ aberto: true, aula: null, moduloId: modulo.id })}
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Nova aula
                    </Button>
                  </div>
                </header>

                {modulo.aulas.length === 0 ? (
                  <div className="flex items-center justify-between gap-3 px-5 py-4 text-sm text-fg-muted">
                    <span className="inline-flex items-center gap-2">
                      <FileText className="size-4" aria-hidden="true" />
                      Módulo sem aulas ainda — use "Nova aula" para adicionar a primeira.
                    </span>
                  </div>
                ) : (
                  <ul className="divide-y divide-line">
                    {modulo.aulas.map((aula) => (
                      <li key={aula.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-line bg-bg-elev text-xs font-medium text-fg-muted">
                            {aula.position}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-fg">{aula.title}</p>
                            <p className="text-xs text-fg-muted">
                              {aula.contentMd.length.toLocaleString("pt-BR")} caracteres
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            to={`/leitor?aula=${aula.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-primary-lume transition-colors hover:border-line-primary hover:text-primary"
                          >
                            <BookOpenText className="size-3.5" aria-hidden="true" />
                            Ler
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDialogoAula({ aberto: true, aula, moduloId: modulo.id })}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-400 hover:text-red-300"
                            onClick={() => setAlvoExclusao({ tipo: "aula", id: aula.id, titulo: aula.title })}
                          >
                            Excluir
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="flex items-center gap-2 text-xs text-fg-muted">
        <FileText className="size-3.5" aria-hidden="true" />
        Dica: além de digitar as aulas aqui, você pode importar materiais na página{" "}
        <Link to="/importar" className="text-primary-lume hover:text-primary">
          Importar materiais
        </Link>
        .
      </p>

      {/* Diálogos */}
      <CursoFormDialog
        aberto={editarCurso}
        curso={curso}
        categorias={categorias}
        carregando={salvandoCurso}
        erro={erroCurso}
        onSalvar={salvarCurso}
        onFechar={() => {
          setEditarCurso(false);
          setErroCurso(null);
        }}
      />
      <ModuloFormDialog
        aberto={dialogoModulo.aberto}
        tituloInicial={dialogoModulo.titulo}
        carregando={executando}
        erro={erro}
        onSalvar={salvarModulo}
        onFechar={() => setDialogoModulo({ aberto: false, id: null, titulo: "" })}
      />
      <AulaFormDialog
        aberto={dialogoAula.aberto}
        tituloInicial={dialogoAula.aula?.title ?? ""}
        conteudoInicial={dialogoAula.aula?.contentMd ?? ""}
        carregando={executando}
        erro={erro}
        onSalvar={salvarAula}
        onFechar={() => setDialogoAula({ aberto: false, aula: null, moduloId: "" })}
      />
      <ConfirmDialog
        aberto={alvoExclusao !== null}
        titulo={
          alvoExclusao?.tipo === "curso"
            ? "Excluir curso"
            : alvoExclusao?.tipo === "modulo"
              ? "Excluir módulo"
              : "Excluir aula"
        }
        mensagem={mensagemExclusao}
        carregando={executando}
        onConfirmar={() => void executarExclusao()}
        onFechar={() => setAlvoExclusao(null)}
      />
    </div>
  );
}
