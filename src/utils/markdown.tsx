import type { ReactNode } from "react";

/**
 * Renderizador de Markdown minimalista e SEGURO para o Leitor de aulas
 * (Parte 5): constrói nós React a partir de texto plano — nunca usa
 * innerHTML, então qualquer conteúdo importado (PDF/DOCX/TXT/MD) é exibido
 * como texto escapado, sem risco de XSS.
 *
 * Suporte: títulos (# a ######), negrito, itálico, código inline, blocos de
 * código cercados, listas ordenadas e não ordenadas (um nível de aninhamento),
 * citações, separadores e parágrafos. Links só aceitam http(s).
 */

interface Bloco {
  tipo: "titulo" | "paragrafo" | "codigo" | "citacao" | "lista-u" | "lista-o" | "hr";
  nivel: number;
  linhas: string[];
}

/** Classe de estilo por nível de título (tipografia do Leitor). */
const CLASSES_TITULO: Record<number, string> = {
  1: "text-2xl font-bold text-fg",
  2: "text-xl font-bold text-fg",
  3: "text-lg font-semibold text-fg",
  4: "text-base font-semibold text-fg",
  5: "text-sm font-semibold text-fg",
  6: "text-sm font-semibold text-fg-muted",
};

const PADRAO_LINK = /^\[(.+)\]\((https?:\/\/[^\s)]+)\)$/;

/** Inline: código, negrito, itálico e links — texto sempre escapado. */
function inline(texto: string, chave: string): ReactNode[] {
  const nos: ReactNode[] = [];
  const padrao =
    /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*?\*|_[^_\s][^_]*?_|\[[^\]]+\]\([^)\s]+\))/g;
  let ultimo = 0;
  let match: RegExpExecArray | null;
  let indice = 0;

  while ((match = padrao.exec(texto)) !== null) {
    if (match.index > ultimo) {
      nos.push(texto.slice(ultimo, match.index));
    }
    const trecho = match[0];
    const chaveNo = `${chave}-i${indice}`;
    indice += 1;

    if (trecho.startsWith("`")) {
      nos.push(
        <code
          key={chaveNo}
          className="rounded bg-bg-elev px-1.5 py-0.5 font-mono text-[0.9em] text-primary-lume"
        >
          {trecho.slice(1, -1)}
        </code>,
      );
    } else if (trecho.startsWith("**") || trecho.startsWith("__")) {
      nos.push(
        <strong key={chaveNo} className="font-semibold text-fg">
          {inline(trecho.slice(2, -2), chaveNo)}
        </strong>,
      );
    } else if (trecho.startsWith("*") || trecho.startsWith("_")) {
      nos.push(<em key={chaveNo}>{inline(trecho.slice(1, -1), chaveNo)}</em>);
    } else {
      const link = PADRAO_LINK.exec(trecho);
      if (link) {
        nos.push(
          <a
            key={chaveNo}
            href={link[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-lume underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
          >
            {link[1]}
          </a>,
        );
      } else {
        nos.push(trecho);
      }
    }
    ultimo = match.index + trecho.length;
  }
  if (ultimo < texto.length) nos.push(texto.slice(ultimo));
  return nos;
}

/** Identifica o tipo de bloco a partir de uma linha. */
function classificarLinha(linha: string): Bloco | null {
  const titulo = /^(#{1,6})\s+(.*)$/.exec(linha);
  if (titulo) {
    return { tipo: "titulo", nivel: titulo[1].length, linhas: [titulo[2]] };
  }
  if (/^\s*(-{3,}|\*{3,})\s*$/.test(linha)) {
    return { tipo: "hr", nivel: 0, linhas: [] };
  }
  const citacao = /^>\s?(.*)$/.exec(linha);
  if (citacao) {
    return { tipo: "citacao", nivel: 0, linhas: [citacao[1]] };
  }
  const listaNaoOrdenada = /^(\s*)[-*•]\s+(.*)$/.exec(linha);
  if (listaNaoOrdenada) {
    return {
      tipo: "lista-u",
      nivel: Math.min(listaNaoOrdenada[1].length >= 2 ? 1 : 0, 1),
      linhas: [listaNaoOrdenada[2]],
    };
  }
  const listaOrdenada = /^(\s*)\d+[.)]\s+(.*)$/.exec(linha);
  if (listaOrdenada) {
    return {
      tipo: "lista-o",
      nivel: Math.min(listaOrdenada[1].length >= 2 ? 1 : 0, 1),
      linhas: [listaOrdenada[2]],
    };
  }
  if (linha.trim().length === 0) return null;
  return { tipo: "paragrafo", nivel: 0, linhas: [linha] };
}

/** Separa o texto em blocos (inclui blocos de código cercados). */
function blocos(texto: string): Bloco[] {
  const resultado: Bloco[] = [];
  const linhas = texto.split("\n");
  let atual: Bloco | null = null;
  let emCodigo = false;

  for (const linha of linhas) {
    if (emCodigo) {
      if (/^\s*```/.test(linha)) {
        resultado.push(atual as Bloco);
        atual = null;
        emCodigo = false;
      } else {
        atual?.linhas.push(linha);
      }
      continue;
    }
    if (/^\s*```/.test(linha)) {
      if (atual) resultado.push(atual);
      atual = { tipo: "codigo", nivel: 0, linhas: [] };
      emCodigo = true;
      continue;
    }
    const bloco = classificarLinha(linha);
    if (bloco === null) {
      if (atual) resultado.push(atual);
      atual = null;
      continue;
    }
    if (
      atual &&
      atual.tipo === bloco.tipo &&
      atual.nivel === bloco.nivel &&
      bloco.tipo !== "titulo" &&
      bloco.tipo !== "hr"
    ) {
      atual.linhas.push(...bloco.linhas);
    } else {
      if (atual) resultado.push(atual);
      atual = bloco;
    }
  }
  if (atual) resultado.push(atual);
  return resultado;
}

function renderizarBloco(bloco: Bloco, chave: string): ReactNode {
  switch (bloco.tipo) {
    case "titulo": {
      // h1 vira h2 (título da aula já ocupa o h1 da página).
      const nivel = Math.min(Math.max(bloco.nivel, 2), 4);
      const conteudo = inline(bloco.linhas.join(" "), chave);
      if (nivel === 2) {
        return (
          <h2 key={chave} className={cnTitulo(bloco.nivel)}>
            {conteudo}
          </h2>
        );
      }
      if (nivel === 3) {
        return (
          <h3 key={chave} className={cnTitulo(bloco.nivel)}>
            {conteudo}
          </h3>
        );
      }
      return (
        <h4 key={chave} className={cnTitulo(bloco.nivel)}>
          {conteudo}
        </h4>
      );
    }
    case "paragrafo":
      return (
        <p key={chave} className="text-[15px] leading-7 text-fg/90 sm:text-base">
          {inline(bloco.linhas.join(" "), chave)}
        </p>
      );
    case "codigo":
      return (
        <pre
          key={chave}
          className="overflow-x-auto rounded-xl border border-line bg-bg-elev p-4 font-mono text-[13px] leading-6 text-fg/90"
        >
          <code>{bloco.linhas.join("\n")}</code>
        </pre>
      );
    case "citacao":
      return (
        <blockquote
          key={chave}
          className="border-l-2 border-primary/50 pl-4 text-[15px] italic leading-7 text-fg-muted sm:text-base"
        >
          {inline(bloco.linhas.join(" "), chave)}
        </blockquote>
      );
    case "hr":
      return <hr key={chave} className="border-line" />;
    case "lista-u":
      return (
        <ul key={chave} className="list-disc space-y-1.5 pl-6 text-[15px] leading-7 text-fg/90 sm:text-base">
          {bloco.linhas.map((item, i) => (
            <li key={`${chave}-${i}`}>{inline(item, `${chave}-${i}`)}</li>
          ))}
        </ul>
      );
    case "lista-o":
      return (
        <ol key={chave} className="list-decimal space-y-1.5 pl-6 text-[15px] leading-7 text-fg/90 sm:text-base">
          {bloco.linhas.map((item, i) => (
            <li key={`${chave}-${i}`}>{inline(item, `${chave}-${i}`)}</li>
          ))}
        </ol>
      );
  }
}

function cnTitulo(nivelOriginal: number): string {
  return `${CLASSES_TITULO[nivelOriginal] ?? CLASSES_TITULO[4]} mt-2`;
}

/**
 * Renderiza o conteúdo Markdown em elementos React estilizados com a
 * identidade da plataforma. Blocos inválidos simplesmente viram parágrafos.
 */
export function markdownParaNos(conteudo: string): ReactNode[] {
  return blocos(conteudo ?? "").map((bloco, i) => renderizarBloco(bloco, `md-${i}`));
}
