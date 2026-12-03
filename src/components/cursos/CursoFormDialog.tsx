import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type { Categoria } from "@/services/supabase/categorias";
import type { CategorySlug, Course } from "@/types/domain";

/**
 * Formulário de criação/edição de curso (Parte 4): título, descrição e
 * categoria profissional (associação às categorias do seed da Parte 2).
 */

export interface DadosCursoForm {
  title: string;
  description: string | null;
  category: CategorySlug | null;
}

const LIMITE_DESCRICAO = 2000;

export interface CursoFormDialogProps {
  aberto: boolean;
  /** Curso em edição, ou nulo para criação. */
  curso: Course | null;
  categorias: Categoria[];
  carregando: boolean;
  erro?: string | null;
  onSalvar: (dados: DadosCursoForm) => Promise<void>;
  onFechar: () => void;
}

export function CursoFormDialog({
  aberto,
  curso,
  categorias,
  carregando,
  erro,
  onSalvar,
  onFechar,
}: CursoFormDialogProps) {
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState<string>("");
  const [erroTitulo, setErroTitulo] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    setTitulo(curso?.title ?? "");
    setDescricao(curso?.description ?? "");
    setCategoria(curso?.category ?? "");
    setErroTitulo(null);
  }, [aberto, curso]);

  const salvar = async () => {
    const tituloLimpo = titulo.trim();
    if (tituloLimpo.length < 1 || tituloLimpo.length > 200) {
      setErroTitulo("Informe um título entre 1 e 200 caracteres.");
      return;
    }
    const descricaoLimpa = descricao.trim();
    await onSalvar({
      title: tituloLimpo,
      description: descricaoLimpa.length > 0 ? descricaoLimpa.slice(0, LIMITE_DESCRICAO) : null,
      category: (categoria || null) as CategorySlug | null,
    });
  };

  return (
    <Modal
      aberto={aberto}
      titulo={curso ? "Editar curso" : "Novo curso"}
      onClose={onFechar}
    >
      <form
        className="space-y-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvar();
        }}
      >
        <Input
          label="Título"
          value={titulo}
          onChange={(evento) => setTitulo(evento.target.value)}
          maxLength={200}
          error={erroTitulo}
          placeholder="Ex.: Liderança de equipes na prática"
          autoFocus
          required
        />
        <Textarea
          label="Descrição (opcional)"
          value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)}
          maxLength={LIMITE_DESCRICAO}
          hint={`Opcional, até ${LIMITE_DESCRICAO} caracteres.`}
          placeholder="O que este curso cobre e para qual cargo prepara."
        />
        <Select
          label="Categoria profissional"
          value={categoria}
          onChange={(evento) => setCategoria(evento.target.value)}
          hint="Opcional — usada para filtrar e organizar o acervo."
        >
          <option value="">Sem categoria</option>
          {categorias.map((opcao) => (
            <option key={opcao.slug} value={opcao.slug}>
              {opcao.label}
            </option>
          ))}
        </Select>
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
            {curso ? "Salvar alterações" : "Criar curso"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
