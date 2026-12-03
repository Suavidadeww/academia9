import { markdownParaNos } from "@/utils/markdown";

/**
 * Renderiza conteúdo Markdown com a tipografia da plataforma (Leitor, Parte 5;
 * pré-visualização de aulas e materiais na Parte 4). Seguro por construção:
 * nada de innerHTML — todo texto é nó React escapado.
 */
export function MarkdownView({
  conteudo,
  className = "",
}: {
  conteudo: string;
  className?: string;
}) {
  return (
    <div className={`space-y-4 ${className}`}>{markdownParaNos(conteudo)}</div>
  );
}
