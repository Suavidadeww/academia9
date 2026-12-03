import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { BookOpenText, NotebookPen, Pencil, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import {
  atualizarAnotacao,
  criarAnotacao,
  excluirAnotacao,
  listarAnotacoes,
  type NotaComContexto,
} from "@/services/supabase/anotacoes";

/**
 * Anotações (Parte 5): todas as notas do usuário — vinculadas a aulas ou
 * livres — com busca, criação, edição e exclusão.
 */

function dataCurta(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(iso));
}

export function AnotacoesPage() {
  const [notas, setNotas] = useState<NotaComContexto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [emEdicao, setEmEdicao] = useState<NotaComContexto | null>(null);
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);
  const [paraExcluir, setParaExcluir] = useState<NotaComContexto | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setNotas(await listarAnotacoes());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao carregar as anotações.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return notas;
    return notas.filter((nota) => {
      const contexto = nota.contexto
        ? `${nota.contexto.courseTitle ?? ""} ${nota.contexto.moduleTitle ?? ""} ${nota.contexto.lessonTitle}`
        : "";
      return nota.body.toLowerCase().includes(termo) || contexto.toLowerCase().includes(termo);
    });
  }, [notas, busca]);

  const salvar = async () => {
    const corpo = texto.trim();
    if (!corpo) {
      setErroSalvar("A anotação não pode ficar vazia.");
      return;
    }
    setSalvando(true);
    setErroSalvar(null);
    try {
      if (emEdicao) {
        await atualizarAnotacao(emEdicao.id, corpo);
      } else {
        await criarAnotacao({ lessonId: null, body: corpo });
      }
      setDialogoAberto(false);
      setEmEdicao(null);
      await carregar();
    } catch (falha) {
      setErroSalvar(falha instanceof Error ? falha.message : "Falha ao salvar a anotação.");
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirAnotacao(paraExcluir.id);
      setParaExcluir(null);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao excluir a anotação.");
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-fg sm:text-2xl">Anotações</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Tudo que você registrou durante o estudo — por aula ou notas livres.
          </p>
        </div>
        <Button
          onClick={() => {
            setEmEdicao(null);
            setTexto("");
            setErroSalvar(null);
            setDialogoAberto(true);
          }}
        >
          <NotebookPen className="size-4" aria-hidden="true" />
          Nova anotação
        </Button>
      </header>

      {carregando ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
          <Spinner />
          Carregando anotações...
        </div>
      ) : erro ? (
        <Card className="border-red-500/40 p-5">
          <p className="text-sm text-red-400">{erro}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void carregar()}>
            Tentar novamente
          </Button>
        </Card>
      ) : notas.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="Nenhuma anotação ainda"
          description="Registre ideias enquanto lê: no Leitor, cada aula tem um painel de anotações próprio. Aqui ficam todas, inclusive notas livres."
        >
          <Link to="/leitor">
            <Button>Ir para o Leitor</Button>
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Buscar no texto das anotações e nas aulas..."
              aria-label="Buscar anotações"
              className="h-11 w-full rounded-lg border border-line bg-bg-elev pl-10 pr-3 text-sm text-fg placeholder:text-fg-muted/60 focus:border-primary/60"
            />
          </div>

          {filtradas.length === 0 ? (
            <p className="py-10 text-center text-sm text-fg-muted">
              Nenhuma anotação corresponde a “{busca}”.
            </p>
          ) : (
            <ul className="space-y-3">
              {filtradas.map((nota) => (
                <li key={nota.id}>
                  <Card className="p-4 transition-colors hover:border-line-primary">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      {nota.contexto ? (
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-fg-muted">
                          <BookOpenText className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                          <span className="truncate">
                            {nota.contexto.courseTitle ? `${nota.contexto.courseTitle} › ` : ""}
                            {nota.contexto.moduleTitle ? `${nota.contexto.moduleTitle} › ` : ""}
                            <span className="font-medium text-fg">{nota.contexto.lessonTitle}</span>
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-fg-muted">Nota livre</span>
                      )}
                      <span className="shrink-0 text-[11px] text-fg-muted/80">
                        {dataCurta(nota.updatedAt)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg/90">
                      {nota.body}
                    </p>
                    <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                      {nota.lessonId && (
                        <Link to={`/leitor?aula=${nota.lessonId}`} className="mr-auto">
                          <Button variant="secondary" size="sm">
                            <BookOpenText className="size-3.5" aria-hidden="true" />
                            Abrir no Leitor
                          </Button>
                        </Link>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className={!nota.lessonId ? "ml-auto" : ""}
                        onClick={() => {
                          setEmEdicao(nota);
                          setTexto(nota.body);
                          setErroSalvar(null);
                          setDialogoAberto(true);
                        }}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => setParaExcluir(nota)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Excluir
                      </Button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Criação (nota livre) e edição */}
      <Modal
        aberto={dialogoAberto}
        titulo={emEdicao ? "Editar anotação" : "Nova anotação livre"}
        onClose={() => {
          setDialogoAberto(false);
          setErroSalvar(null);
        }}
      >
        <form
          className="space-y-4"
          onSubmit={(evento) => {
            evento.preventDefault();
            void salvar();
          }}
        >
          <Textarea
            label="Texto da anotação"
            value={texto}
            rows={6}
            onChange={(evento) => setTexto(evento.target.value)}
            error={erroSalvar}
            autoFocus
            hint={
              emEdicao
                ? "Notas vinculadas a uma aula mantêm o vínculo ao serem editadas."
                : "Anotações criadas aqui são livres — para vincular a uma aula, use o painel do Leitor."
            }
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setDialogoAberto(false);
                setErroSalvar(null);
              }}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={salvando}>
              {emEdicao ? "Salvar" : "Criar anotação"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir anotação"
        mensagem="A anotação será removida definitivamente. As aulas e os cursos permanecem intactos."
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onFechar={() => setParaExcluir(null)}
      />
    </div>
  );
}
