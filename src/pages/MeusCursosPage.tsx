import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { BookOpen, ChevronRight, FileText, Folder, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { CursoFormDialog, type DadosCursoForm } from "@/components/cursos/CursoFormDialog";
import { listarCategorias, type Categoria } from "@/services/supabase/categorias";
import {
  atualizarCurso,
  carregarTrilha,
  criarCurso,
  excluirCurso,
} from "@/services/supabase/cursos";
import { CATEGORY_LABELS, type CategorySlug, type Course, type CursoComTrilha } from "@/types/domain";

/**
 * Meus cursos (Parte 4): listagem do acervo com criação, edição e exclusão
 * (sempre com confirmação). Cada card abre a página de detalhe, onde ficam
 * os CRUDs de módulos e aulas.
 */

function dataCurta(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(iso));
}

export function MeusCursosPage() {
  const [trilhas, setTrilhas] = useState<CursoComTrilha[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [cursoEmEdicao, setCursoEmEdicao] = useState<Course | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);

  const [cursoParaExcluir, setCursoParaExcluir] = useState<Course | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [trilhasCarregadas, categoriasCarregadas] = await Promise.all([
        carregarTrilha(),
        listarCategorias(),
      ]);
      setTrilhas(trilhasCarregadas);
      setCategorias(categoriasCarregadas);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao carregar os cursos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const salvar = async (dados: DadosCursoForm) => {
    setSalvando(true);
    setErroSalvar(null);
    try {
      if (cursoEmEdicao) {
        await atualizarCurso(cursoEmEdicao.id, dados);
      } else {
        await criarCurso(dados);
      }
      setDialogoAberto(false);
      setCursoEmEdicao(null);
      await carregar();
    } catch (falha) {
      setErroSalvar(falha instanceof Error ? falha.message : "Falha ao salvar o curso.");
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!cursoParaExcluir) return;
    setExcluindo(true);
    try {
      await excluirCurso(cursoParaExcluir.id);
      setCursoParaExcluir(null);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao excluir o curso.");
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-fg sm:text-2xl">Meus cursos</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Crie, organize e edite cursos em módulos e aulas — a base do estudo por texto.
          </p>
        </div>
        <Button
          onClick={() => {
            setCursoEmEdicao(null);
            setDialogoAberto(true);
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          Novo curso
        </Button>
      </header>

      {carregando ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
          <Spinner />
          Carregando cursos...
        </div>
      ) : erro ? (
        <Card className="border-red-500/40 p-5">
          <p className="text-sm text-red-400">{erro}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void carregar()}>
            Tentar novamente
          </Button>
        </Card>
      ) : trilhas.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nenhum curso por aqui ainda"
          description="Crie seu primeiro curso manualmente e organize em módulos e aulas. Você também pode importar materiais (PDF, DOCX, TXT e Markdown) para a Biblioteca."
        >
          <Button onClick={() => setDialogoAberto(true)}>
            <Plus className="size-4" aria-hidden="true" />
            Criar o primeiro curso
          </Button>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {trilhas.map((trilha) => {
            const totalAulas = trilha.modulos.reduce((soma, m) => soma + m.aulas.length, 0);
            return (
              <li key={trilha.curso.id} className="h-full">
                <Card className="flex h-full flex-col p-5 transition-colors hover:border-line-primary">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold leading-snug text-fg">
                      <Link
                        to={`/cursos/${trilha.curso.id}`}
                        className="hover:text-primary-lume"
                      >
                        {trilha.curso.title}
                      </Link>
                    </h2>
                    {trilha.curso.category && (
                      <Badge variant="primary" className="shrink-0">
                        {CATEGORY_LABELS[trilha.curso.category as CategorySlug] ?? trilha.curso.category}
                      </Badge>
                    )}
                  </div>
                  {trilha.curso.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-fg-muted">
                      {trilha.curso.description}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Folder className="size-3.5" aria-hidden="true" />
                      {trilha.modulos.length} módulo{trilha.modulos.length === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="size-3.5" aria-hidden="true" />
                      {totalAulas} aula{totalAulas === 1 ? "" : "s"}
                    </span>
                    <span>Atualizado em {dataCurta(trilha.curso.updatedAt)}</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
                    <Link
                      to={`/cursos/${trilha.curso.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-primary-lume hover:text-primary"
                    >
                      Abrir curso
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Link>
                    <div className="flex gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setCursoEmEdicao(trilha.curso);
                          setDialogoAberto(true);
                        }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => setCursoParaExcluir(trilha.curso)}
                      >
                        Excluir
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <CursoFormDialog
        aberto={dialogoAberto}
        curso={cursoEmEdicao}
        categorias={categorias}
        carregando={salvando}
        erro={erroSalvar}
        onSalvar={salvar}
        onFechar={() => {
          setDialogoAberto(false);
          setErroSalvar(null);
        }}
      />

      <ConfirmDialog
        aberto={cursoParaExcluir !== null}
        titulo="Excluir curso"
        mensagem={
          cursoParaExcluir
            ? `Excluir "${cursoParaExcluir.title}" remove definitivamente o curso, seus módulos, aulas e as anotações vinculadas. Esta ação não pode ser desfeita (a lixeira com restauração chega na Parte 10).`
            : ""
        }
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onFechar={() => setCursoParaExcluir(null)}
      />
    </div>
  );
}
