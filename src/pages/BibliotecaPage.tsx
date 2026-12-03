import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { FileUp, LibraryBig, Pencil, Search, Trash2 } from "lucide-react";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import {
  atualizarMaterial,
  excluirMaterial,
  listarMateriais,
} from "@/services/supabase/materiais";
import type { Material, MaterialFormat } from "@/types/domain";
import { formatarTamanho, rotuloFormato } from "@/utils/importacao";

/**
 * Biblioteca (Parte 4): listagem dos materiais importados com busca simples
 * (título e conteúdo), pré-visualização, renomear/ajustar conteúdo e exclusão
 * com confirmação.
 */

function dataCurta(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(iso));
}

const COR_FORMATO: Record<MaterialFormat, "primary" | "neutral"> = {
  pdf: "primary",
  docx: "primary",
  txt: "neutral",
  md: "neutral",
};

export function BibliotecaPage() {
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const [visualizado, setVisualizado] = useState<Material | null>(null);
  const [emEdicao, setEmEdicao] = useState<Material | null>(null);
  const [tituloEdicao, setTituloEdicao] = useState("");
  const [conteudoEdicao, setConteudoEdicao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Material | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setMateriais(await listarMateriais());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao carregar a biblioteca.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return materiais;
    return materiais.filter(
      (material) =>
        material.title.toLowerCase().includes(termo) ||
        material.contentMd.toLowerCase().includes(termo),
    );
  }, [materiais, busca]);

  const salvarEdicao = async () => {
    if (!emEdicao) return;
    const titulo = tituloEdicao.trim();
    if (titulo.length < 1 || titulo.length > 200) {
      setErroEdicao("O título deve ter entre 1 e 200 caracteres.");
      return;
    }
    setSalvando(true);
    setErroEdicao(null);
    try {
      await atualizarMaterial(emEdicao.id, {
        title: titulo,
        contentMd: conteudoEdicao,
      });
      setEmEdicao(null);
      setVisualizado(null);
      await carregar();
    } catch (falha) {
      setErroEdicao(falha instanceof Error ? falha.message : "Falha ao salvar o material.");
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirMaterial(paraExcluir.id);
      setParaExcluir(null);
      setVisualizado(null);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao excluir o material.");
    } finally {
      setExcluindo(false);
    }
  };

  const abrirEdicao = (material: Material) => {
    setEmEdicao(material);
    setTituloEdicao(material.title);
    setConteudoEdicao(material.contentMd);
    setErroEdicao(null);
  };

  return (
    <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-fg sm:text-2xl">Biblioteca</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Materiais importados (PDF, DOCX, TXT e Markdown) com o texto pronto para estudo.
          </p>
        </div>
        <Link to="/importar">
          <Button>
            <FileUp className="size-4" aria-hidden="true" />
            Importar material
          </Button>
        </Link>
      </header>

      {carregando ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
          <Spinner />
          Carregando biblioteca...
        </div>
      ) : erro ? (
        <Card className="border-red-500/40 p-5">
          <p className="text-sm text-red-400">{erro}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void carregar()}>
            Tentar novamente
          </Button>
        </Card>
      ) : materiais.length === 0 ? (
        <EmptyState
          icon={LibraryBig}
          title="Biblioteca vazia"
          description="Importe PDF, DOCX, TXT ou Markdown para reunir seus materiais de estudo em um só lugar."
        >
          <Link to="/importar">
            <Button>
              <FileUp className="size-4" aria-hidden="true" />
              Importar o primeiro material
            </Button>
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
              placeholder="Buscar por título ou conteúdo..."
              aria-label="Buscar materiais"
              className="h-11 w-full rounded-lg border border-line bg-bg-elev pl-10 pr-3 text-sm text-fg placeholder:text-fg-muted/60 focus:border-primary/60"
            />
          </div>

          {filtrados.length === 0 ? (
            <p className="py-10 text-center text-sm text-fg-muted">
              Nenhum material corresponde a “{busca}”.
            </p>
          ) : (
            <ul className="space-y-3">
              {filtrados.map((material) => (
                <li key={material.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:border-line-primary">
                    <button
                      type="button"
                      onClick={() => setVisualizado(material)}
                      className="min-w-0 flex-1 text-left"
                      aria-label={`Abrir ${material.title}`}
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant={COR_FORMATO[material.format]} className="shrink-0">
                          {rotuloFormato(material.format)}
                        </Badge>
                        <h2 className="truncate text-sm font-semibold text-fg hover:text-primary-lume">
                          {material.title}
                        </h2>
                      </div>
                      <p className="mt-1.5 truncate text-xs text-fg-muted">
                        {material.contentMd.slice(0, 140)}…
                      </p>
                      <p className="mt-1 text-xs text-fg-muted/80">
                        {formatarTamanho(material.sizeBytes)} ·{" "}
                        {material.contentMd.length.toLocaleString("pt-BR")} caracteres ·{" "}
                        {dataCurta(material.updatedAt)}
                      </p>
                    </button>
                    <div className="flex shrink-0 gap-1.5">
                      <Button variant="secondary" size="sm" onClick={() => setVisualizado(material)}>
                        Ler
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => abrirEdicao(material)}
                        aria-label={`Editar ${material.title}`}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => setParaExcluir(material)}
                        aria-label={`Excluir ${material.title}`}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Pré-visualização do material */}
      <Modal
        aberto={visualizado !== null}
        titulo={visualizado?.title ?? ""}
        onClose={() => setVisualizado(null)}
        largura="max-w-3xl"
      >
        {visualizado && (
          <div className="space-y-4">
            <p className="text-xs text-fg-muted">
              {rotuloFormato(visualizado.format)} · {formatarTamanho(visualizado.sizeBytes)} ·{" "}
              {visualizado.contentMd.length.toLocaleString("pt-BR")} caracteres
            </p>
            {visualizado.format === "md" ? (
              <MarkdownView conteudo={visualizado.contentMd} />
            ) : (
              <p className="whitespace-pre-wrap text-[15px] leading-7 text-fg/90 sm:text-base">
                {visualizado.contentMd}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="secondary" size="sm" onClick={() => abrirEdicao(visualizado)}>
                <Pencil className="size-3.5" aria-hidden="true" />
                Editar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-400 hover:text-red-300"
                onClick={() => setParaExcluir(visualizado)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Excluir
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edição de título e conteúdo */}
      <Modal
        aberto={emEdicao !== null}
        titulo="Editar material"
        onClose={() => {
          setEmEdicao(null);
          setErroEdicao(null);
        }}
        largura="max-w-3xl"
      >
        {emEdicao && (
          <form
            className="space-y-4"
            onSubmit={(evento) => {
              evento.preventDefault();
              void salvarEdicao();
            }}
          >
            <Input
              label="Título"
              value={tituloEdicao}
              maxLength={200}
              onChange={(evento) => setTituloEdicao(evento.target.value)}
              error={erroEdicao}
              autoFocus
              required
            />
            <Textarea
              label="Conteúdo"
              value={conteudoEdicao}
              rows={12}
              onChange={(evento) => setConteudoEdicao(evento.target.value)}
              className="font-mono text-[13px] leading-6"
              hint={`${conteudoEdicao.length.toLocaleString("pt-BR")} caracteres — limite de 500.000.`}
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
        )}
      </Modal>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir material"
        mensagem={
          paraExcluir
            ? `Excluir "${paraExcluir.title}" remove o material definitivamente. Esta ação não pode ser desfeita (a lixeira com restauração chega na Parte 10).`
            : ""
        }
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onFechar={() => setParaExcluir(null)}
      />
    </div>
  );
}
