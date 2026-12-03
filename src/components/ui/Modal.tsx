import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Janela modal básica da plataforma: overlay escuro, painel na superfície
 * da paleta, fechamento por ESC e clique fora, com `aria-modal`. Usada por
 * formulários de CRUD (Parte 4), pré-visualização de materiais e anotações
 * (Parte 5).
 */

export interface ModalProps {
  aberto: boolean;
  titulo: string;
  onClose: () => void;
  children: ReactNode;
  /** Largura máxima do painel (classes Tailwind). */
  largura?: string;
}

export function Modal({ aberto, titulo, onClose, children, largura = "max-w-lg" }: ModalProps) {
  const painelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") onClose();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, onClose]);

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        autoFocus
        tabIndex={-1}
        className={`relative m-0 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-glow sm:m-4 sm:rounded-2xl ${largura}`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-fg sm:text-base">{titulo}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg border border-line p-1.5 text-fg-muted transition-colors hover:text-fg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
