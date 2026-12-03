import { useRef, useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, FileText, LibraryBig, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  EXTENSOES_ACEITAS,
  ErroImportacao,
  formatarTamanho,
  importarArquivo,
  LIMITES_IMPORTACAO,
  rotuloFormato,
  tituloDoArquivo,
} from "@/utils/importacao";
import type { MaterialFormat } from "@/types/domain";
import { criarMaterial } from "@/services/supabase/materiais";

/**
 * Importar materiais (Parte 4): upload de PDF, DOCX, TXT e Markdown com
 * extração de texto no navegador (sem enviar o arquivo original ao Storage —
 * ver SEGURANCA.md, seção 10). O texto extraído pode ser revisado antes de
 * salvar na Biblioteca.
 */

interface ArquivoPreparado {
  formato: MaterialFormat;
  tamanhoBytes: number;
  titulo: string;
  conteudo: string;
}

export function ImportarPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [preparado, setPreparado] = useState<ArquivoPreparado | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  const processarArquivo = async (arquivo: File) => {
    setErro(null);
    setSalvo(false);
    setPreparado(null);
    setProcessando(true);
    try {
      const resultado = await importarArquivo(arquivo);
      setPreparado({
        formato: resultado.formato,
        tamanhoBytes: resultado.tamanhoBytes,
        titulo: tituloDoArquivo(arquivo.name),
        conteudo: resultado.conteudo,
      });
    } catch (falha) {
      if (falha instanceof ErroImportacao) {
        setErro(falha.message);
      } else {
        setErro("Falha inesperada ao ler o arquivo. Tente novamente.");
      }
    } finally {
      setProcessando(false);
    }
  };

  const salvar = async () => {
    if (!preparado) return;
    const titulo = preparado.titulo.trim();
    if (titulo.length < 1) {
      setErro("Informe um título para o material.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      await criarMaterial({
        title: titulo.slice(0, 200),
        format: preparado.formato,
        sizeBytes: preparado.tamanhoBytes,
        contentMd: preparado.conteudo,
      });
      setSalvo(true);
      setPreparado(null);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao salvar o material.");
    } finally {
      setSalvando(false);
    }
  };

  const aoSelecionar = (arquivos: FileList | null) => {
    const arquivo = arquivos?.[0];
    if (arquivo) void processarArquivo(arquivo);
  };

  return (
    <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-xl font-bold text-fg sm:text-2xl">Importar materiais</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Envie PDF, DOCX, TXT ou Markdown: o texto é extraído aqui no navegador,
          revisável antes de entrar na Biblioteca.
        </p>
      </header>

      {salvo && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-emerald-500/40 p-4">
          <p className="flex items-center gap-2 text-sm text-emerald-400">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Material salvo na Biblioteca com sucesso.
          </p>
          <div className="flex gap-2">
            <Link to="/biblioteca" className="inline-flex">
              <Button variant="secondary" size="sm">
                <LibraryBig className="size-3.5" aria-hidden="true" />
                Ver na Biblioteca
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => setSalvo(false)}>
              Importar outro
            </Button>
          </div>
        </Card>
      )}

      {!preparado ? (
        <Card
          className={`border-dashed p-8 text-center transition-colors ${
            arrastando ? "border-primary/60 bg-primary/5" : ""
          }`}
        >
          <div
            onDragOver={(evento) => {
              evento.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={(evento) => {
              evento.preventDefault();
              setArrastando(false);
              aoSelecionar(evento.dataTransfer.files);
            }}
            className="flex flex-col items-center gap-4"
          >
            <span className="flex size-14 items-center justify-center rounded-2xl border border-line-primary bg-primary/10 text-primary-lume shadow-glow-sm">
              <Upload className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-fg">
                Arraste um arquivo aqui ou selecione no seu dispositivo
              </p>
              <p className="mt-1 text-xs text-fg-muted">
                Formatos aceitos: PDF, DOCX, TXT e Markdown · Limites:{" "}
                {formatarTamanho(LIMITES_IMPORTACAO.tamanhoDocumentoBytes)} para PDF/DOCX,{" "}
                {formatarTamanho(LIMITES_IMPORTACAO.tamanhoTextoBytes)} para TXT/Markdown
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={EXTENSOES_ACEITAS}
              className="sr-only"
              onChange={(evento) => aoSelecionar(evento.target.files)}
            />
            <Button onClick={() => inputRef.current?.click()} loading={processando}>
              {processando ? "Extraindo texto..." : "Selecionar arquivo"}
            </Button>
            {processando && (
              <p className="text-xs text-fg-muted">
                Documentos grandes podem levar alguns segundos.
              </p>
            )}
          </div>
        </Card>
      ) : (
        <Card className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl border border-line-primary bg-primary/10 text-primary-lume">
                <FileText className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-fg">
                  {rotuloFormato(preparado.formato)} · {formatarTamanho(preparado.tamanhoBytes)}
                </p>
                <p className="text-xs text-fg-muted">
                  {preparado.conteudo.length.toLocaleString("pt-BR")} caracteres extraídos — revise abaixo antes de salvar.
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPreparado(null)}
              disabled={salvando}
            >
              <X className="size-3.5" aria-hidden="true" />
              Descartar
            </Button>
          </div>

          <Input
            label="Título do material"
            value={preparado.titulo}
            maxLength={200}
            onChange={(evento) => setPreparado({ ...preparado, titulo: evento.target.value })}
          />

          <Textarea
            label="Texto extraído (editável)"
            value={preparado.conteudo}
            rows={12}
            onChange={(evento) => setPreparado({ ...preparado, conteudo: evento.target.value })}
            className="font-mono text-[13px] leading-6"
            hint={`${preparado.conteudo.length.toLocaleString("pt-BR")} de ${LIMITES_IMPORTACAO.maxCaracteresConteudo.toLocaleString("pt-BR")} caracteres permitidos.`}
          />

          {erro && (
            <p className="text-xs text-red-400" role="alert">
              {erro}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setPreparado(null)} disabled={salvando}>
              Cancelar
            </Button>
            <Button onClick={() => void salvar()} loading={salvando}>
              Salvar na Biblioteca
            </Button>
          </div>
        </Card>
      )}

      {erro && !preparado && (
        <Card className="border-red-500/40 p-4">
          <p className="text-sm text-red-400">{erro}</p>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-fg">Como funciona</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-fg-muted">
          <li>
            <strong className="text-fg">1. Extração no navegador</strong> — o arquivo nunca sai
            do seu dispositivo como binário; apenas o texto lido é enviado ao banco.
          </li>
          <li>
            <strong className="text-fg">2. Revisão</strong> — o texto extraído pode ser ajustado
            antes de salvar (útil para PDFs com espaçamento imperfeito).
          </li>
          <li>
            <strong className="text-fg">3. Biblioteca</strong> — o material fica listado em{" "}
            <Link to="/biblioteca" className="text-primary-lume hover:text-primary">
              Biblioteca
            </Link>{" "}
            com busca por título e conteúdo.
          </li>
        </ul>
      </Card>
    </div>
  );
}
