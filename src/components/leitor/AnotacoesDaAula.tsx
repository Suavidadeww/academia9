import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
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
 * Anotações da aula corrente (Parte 5): painel no rodapé do Leitor com
 * criação, edição e exclusão — todas as notas já ficam vinculadas à aula
 * aberta (notes.lesson_id), com exclusão em cascata garantida pelo banco.
 */

function dataCurta(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(iso));
}

export function AnotacoesDaAula({ aulaId }: { aulaId: string }) {
  const [notas, setNotas] = useState<NotaComContexto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [novaNota, setNovaNota] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [emEdicao, setEmEdicao] = useState<NotaComContexto | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);
  const [paraExcluir, setParaExcluir] = useState<NotaComContexto | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setNotas(await listarAnotacoes(aulaId));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao carregar as anotações.");
    } finally {
      setCarregando(false);
    }
  }, [aulaId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const adicionar = async () => {
    const corpo = novaNota.trim();
    if (!corpo) return;
    setSalvando(true);
    try {
      await criarAnotacao({ lessonId: aulaId, body: corpo.slice(0, 50000) });
      setNovaNota("");
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao salvar a anotação.");
    } finally {
      setSalvando(false);
    }
  };

  const salvarEdicao = async () => {
    if (!emEdicao) return;
    const corpo = textoEdicao.trim();
    if (!corpo) {
      setErroEdicao("A anotação não pode ficar vazia.");
      return;
    }
    setSalvando(true);
    setErroEdicao(null);
    try {
      await atualizarAnotacao(emEdicao.id, corpo);
      setEmEdicao(null);
      await carregar();
    } catch (falha) {
      setErroEdicao(falha instanceof Error ? falha.message : "Falha ao atualizar a anotação.");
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
    <Card className="p-5">
      <header className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
          <NotebookPen className="size-4 text-primary" aria-hidden="true" />
          Anotações desta aula
          <span className="text-fg-muted">({notas.length})</span>
        </h2>
        <Link
          to="/anotacoes"
          className="text-xs font-medium text-primary-lume hover:text-primary"
        >
          Ver todas
        </Link>
      </header>

      <form
        className="mt-4 space-y-2"
        onSubmit={(evento) => {
          evento.preventDefault();
          void adicionar();
        }}
      >
        <Textarea
          label="Nova anotação"
          value={novaNota}
          onChange={(evento) => setNovaNota(evento.target.value)}
          rows={3}
          placeholder="Registre aqui o que quiser lembrar desta aula..."
          hint={`${novaNota.length.toLocaleString("pt-BR")} caracteres · vinculada automaticamente a esta aula`}
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" loading={salvando} disabled={novaNota.trim().length === 0}>
            Salvar anotação
          </Button>
        </div>
      </form>

      {erro && <p className="mt-3 text-xs text-red-400">{erro}</p>}

      <div className="mt-2 space-y-3">
        {carregando ? (
          <div className="flex items-center gap-2 py-3 text-sm text-fg-muted">
            <Spinner className="size-4" />
            Carregando anotações...
          </div>
        ) : notas.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-bg-elev/40 px-4 py-6 text-center text-sm text-fg-muted">
            Nenhuma anotação nesta aula ainda.
          </p>
        ) : (
          <ul className="space-y-3">
            {notas.map((nota) => (
              <li
                key={nota.id}
                className="rounded-xl border border-line bg-bg-elev/50 px-4 py-3"
              >
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg/90">
                  {nota.body}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-fg-muted/80">
                    {dataCurta(nota.updatedAt)}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEmEdicao(nota);
                        setTextoEdicao(nota.body);
                        setErroEdicao(null);
                      }}
                      aria-label="Editar anotação"
                      className="rounded-md p-1.5 text-fg-muted transition-colors hover:text-fg"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setParaExcluir(nota)}
                      aria-label="Excluir anotação"
                      className="rounded-md p-1.5 text-fg-muted transition-colors hover:text-red-400"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Edição de anotação */}
      <Modal
        aberto={emEdicao !== null}
        titulo="Editar anotação"
        onClose={() => {
          setEmEdicao(null);
          setErroEdicao(null);
        }}
      >
        <form
          className="space-y-4"
          onSubmit={(evento) => {
            evento.preventDefault();
            void salvarEdicao();
          }}
        >
          <Textarea
            label="Texto da anotação"
            value={textoEdicao}
            rows={6}
            onChange={(evento) => setTextoEdicao(evento.target.value)}
            error={erroEdicao}
            autoFocus
            hint="Até 50.000 caracteres por anotação."
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setEmEdicao(null);
                setErroEdicao(null);
              }}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={salvando}>
              Salvar
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir anotação"
        mensagem="A anotação será removida definitivamente. A aula permanece intacta."
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onFechar={() => setParaExcluir(null)}
      />
    </Card>
  );
}
