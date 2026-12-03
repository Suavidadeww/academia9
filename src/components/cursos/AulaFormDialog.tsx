import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { LIMITES_IMPORTACAO } from "@/utils/importacao";

/**
 * Diálogos de módulo (Parte 4) — título do módulo — e de aula (Parte 4) —
 * título + conteúdo em Markdown. A edição de aula é em Markdown puro por
 * decisão de escopo (sem editor rico: ver ROADMAP, Parte 4).
 */

/* ------------------------------------------------------------------ */
/* Módulo                                                              */
/* ------------------------------------------------------------------ */

export interface ModuloFormDialogProps {
  aberto: boolean;
  /** Título atual em edição, ou nulo/"" para criação. */
  tituloInicial: string;
  carregando: boolean;
  erro?: string | null;
  onSalvar: (title: string) => Promise<void>;
  onFechar: () => void;
}

export function ModuloFormDialog({
  aberto,
  tituloInicial,
  carregando,
  erro,
  onSalvar,
  onFechar,
}: ModuloFormDialogProps) {
  const [titulo, setTitulo] = useState("");
  const [erroTitulo, setErroTitulo] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    setTitulo(tituloInicial);
    setErroTitulo(null);
  }, [aberto, tituloInicial]);

  const salvar = async () => {
    const limpo = titulo.trim();
    if (limpo.length < 1 || limpo.length > 200) {
      setErroTitulo("Informe um título entre 1 e 200 caracteres.");
      return;
    }
    await onSalvar(limpo);
  };

  return (
    <Modal aberto={aberto} titulo={tituloInicial ? "Editar módulo" : "Novo módulo"} onClose={onFechar} largura="max-w-md">
      <form
        className="space-y-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvar();
        }}
      >
        <Input
          label="Título do módulo"
          value={titulo}
          onChange={(evento) => setTitulo(evento.target.value)}
          maxLength={200}
          error={erroTitulo}
          placeholder="Ex.: Fundamentos de supervisão"
          autoFocus
          required
        />
        {erro ? (
          <p className="text-xs text-red-400" role="alert">
            {erro}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onFechar} disabled={carregando} type="button">
            Cancelar
          </Button>
          <Button type="submit" loading={carregando}>
            {tituloInicial ? "Salvar" : "Criar módulo"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Aula                                                                */
/* ------------------------------------------------------------------ */

export interface AulaFormDialogProps {
  aberto: boolean;
  /** Aula em edição (título + conteúdo), ou nula para criação. */
  tituloInicial: string;
  conteudoInicial: string;
  carregando: boolean;
  erro?: string | null;
  onSalvar: (dados: { title: string; contentMd: string }) => Promise<void>;
  onFechar: () => void;
}

export function AulaFormDialog({
  aberto,
  tituloInicial,
  conteudoInicial,
  carregando,
  erro,
  onSalvar,
  onFechar,
}: AulaFormDialogProps) {
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [erroTitulo, setErroTitulo] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    setTitulo(tituloInicial);
    setConteudo(conteudoInicial);
    setErroTitulo(null);
  }, [aberto, tituloInicial, conteudoInicial]);

  const caracteres = conteudo.length;
  const excesso = caracteres > LIMITES_IMPORTACAO.maxCaracteresConteudo;

  const salvar = async () => {
    const limpo = titulo.trim();
    if (limpo.length < 1 || limpo.length > 200) {
      setErroTitulo("Informe um título entre 1 e 200 caracteres.");
      return;
    }
    await onSalvar({ title: limpo, contentMd: conteudo });
  };

  return (
    <Modal
      aberto={aberto}
      titulo={tituloInicial ? "Editar aula" : "Nova aula"}
      onClose={onFechar}
      largura="max-w-3xl"
    >
      <form
        className="space-y-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvar();
        }}
      >
        <Input
          label="Título da aula"
          value={titulo}
          onChange={(evento) => setTitulo(evento.target.value)}
          maxLength={200}
          error={erroTitulo}
          placeholder="Ex.: Como conduzir uma reunião diária"
          autoFocus
          required
        />
        <Textarea
          label="Conteúdo (Markdown)"
          value={conteudo}
          onChange={(evento) => setConteudo(evento.target.value)}
          rows={14}
          error={excesso ? `Conteúdo muito longo (${caracteres.toLocaleString("pt-BR")} caracteres).` : null}
          hint={`Markdown suportado: títulos, listas, negrito e blocos de código. Limite de ${LIMITES_IMPORTACAO.maxCaracteresConteudo.toLocaleString("pt-BR")} caracteres.`}
          className="font-mono text-[13px] leading-6"
          placeholder={"# Tema da aula\n\nPonto principal da aula.\n\n- Item de apoio\n- Item de apoio"}
        />
        {erro ? (
          <p className="text-xs text-red-400" role="alert">
            {erro}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onFechar} disabled={carregando} type="button">
            Cancelar
          </Button>
          <Button type="submit" loading={carregando} disabled={excesso}>
            {tituloInicial ? "Salvar alterações" : "Criar aula"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
