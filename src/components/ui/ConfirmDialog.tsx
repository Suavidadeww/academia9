import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

/**
 * Confirmação de ações destrutivas (requisito da Parte 4: excluir curso,
 * módulo, aula ou material SEMPRE passa por aqui — nunca exclui em um clique
 * direto). A mensagem descreve a consequência exata, incluindo o efeito
 * cascata quando existir.
 */

export interface ConfirmDialogProps {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  rotuloConfirmar?: string;
  rotuloCancelar?: string;
  perigo?: boolean;
  carregando?: boolean;
  onConfirmar: () => void;
  onFechar: () => void;
}

export function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  rotuloConfirmar = "Excluir definitivamente",
  rotuloCancelar = "Cancelar",
  perigo = true,
  carregando = false,
  onConfirmar,
  onFechar,
}: ConfirmDialogProps) {
  return (
    <Modal aberto={aberto} titulo={titulo} onClose={onFechar} largura="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span
            className={
              perigo
                ? "flex size-10 shrink-0 items-center justify-center rounded-xl border border-red-500/40 bg-red-500/10 text-red-400"
                : "flex size-10 shrink-0 items-center justify-center rounded-xl border border-line-primary bg-primary/10 text-primary-lume"
            }
          >
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed text-fg-muted">{mensagem}</p>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onFechar} disabled={carregando}>
            {rotuloCancelar}
          </Button>
          <Button
            variant={perigo ? "danger" : "primary"}
            onClick={onConfirmar}
            loading={carregando}
          >
            {rotuloConfirmar}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
