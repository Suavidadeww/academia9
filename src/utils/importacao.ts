import type { MaterialFormat } from "@/types/domain";

/**
 * Validação e extração de texto dos arquivos importados (Parte 4).
 *
 * Regras de segurança (docs/SEGURANCA.md, seção 10): validar tamanho e tipo
 * (extensão + MIME quando disponível), limites por arquivo, sanitização do
 * texto extraído e parsing com limite de memória. As bibliotecas pesadas
 * (pdfjs-dist e mammoth) entram por `import()` dinâmico: só são baixadas
 * quando o usuário realmente importa um PDF ou DOCX.
 */

export const LIMITES_IMPORTACAO = {
  /** TXT e Markdown puro. */
  tamanhoTextoBytes: 5 * 1024 * 1024,
  /** PDF e DOCX (documentos maiores são aceitos, extração com cap). */
  tamanhoDocumentoBytes: 15 * 1024 * 1024,
  /** Limite de caracteres salvos no banco (constraint materials_content_length). */
  maxCaracteresConteudo: 500_000,
} as const;

export function limitePorFormato(formato: MaterialFormat): number {
  return formato === "txt" || formato === "md"
    ? LIMITES_IMPORTACAO.tamanhoTextoBytes
    : LIMITES_IMPORTACAO.tamanhoDocumentoBytes;
}

const ROTULO_FORMATO: Record<MaterialFormat, string> = {
  pdf: "PDF",
  docx: "DOCX",
  txt: "TXT",
  md: "Markdown",
};

export function rotuloFormato(formato: MaterialFormat): string {
  return ROTULO_FORMATO[formato];
}

const EXTENSAO_FORMATO: Record<string, MaterialFormat> = {
  pdf: "pdf",
  docx: "docx",
  txt: "txt",
  md: "md",
  markdown: "md",
};

/** Extensões aceitas, para o accept do input de arquivo. */
export const EXTENSOES_ACEITAS = ".pdf,.docx,.txt,.md,.markdown";

export class ErroImportacao extends Error {}

/** Infere o formato pela extensão do nome do arquivo. */
export function formatoDoArquivo(nome: string): MaterialFormat {
  const extensao = nome.split(".").pop()?.toLowerCase() ?? "";
  const formato = EXTENSAO_FORMATO[extensao];
  if (!formato) {
    throw new ErroImportacao(
      "Formato não suportado. Use PDF, DOCX, TXT ou Markdown.",
    );
  }
  return formato;
}

/** Título sugerido a partir do nome do arquivo (sem extensão). */
export function tituloDoArquivo(nome: string): string {
  const semExtensao = nome.replace(/\.[^.]+$/, "").trim();
  const limpo = semExtensao.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!limpo) return "Material importado";
  return limpo.slice(0, 200);
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Sanitização do texto extraído: normaliza quebras de linha, remove
 * caracteres de controle (exceto \n e \t) e aplica o limite de caracteres
 * com aviso explícito de truncamento.
 */
function sanitizarTexto(bruto: string): string {
  const semControle = bruto
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  if (semControle.length <= LIMITES_IMPORTACAO.maxCaracteresConteudo) {
    return semControle;
  }
  const truncado = semControle.slice(0, LIMITES_IMPORTACAO.maxCaracteresConteudo);
  return `${truncado}\n\n[Texto truncado no limite de ${LIMITES_IMPORTACAO.maxCaracteresConteudo.toLocaleString("pt-BR")} caracteres.]`;
}

export interface ResultadoImportacao {
  formato: MaterialFormat;
  tamanhoBytes: number;
  conteudo: string;
}

/** Valida o arquivo (tipo e tamanho) antes de qualquer leitura. */
export function validarArquivo(arquivo: File, formato: MaterialFormat): void {
  const limite = limitePorFormato(formato);
  if (arquivo.size > limite) {
    throw new ErroImportacao(
      `Arquivo muito grande (${formatarTamanho(arquivo.size)}). O limite para ${ROTULO_FORMATO[formato]} é ${formatarTamanho(limite)}.`,
    );
  }
  // Confirmação de MIME quando o navegador informa (defesa extra: extensão
  // já decidiu o formato; MIME só rejeita incompatibilidades evidentes).
  const mime = arquivo.type;
  const mimesIncompativeis: Record<MaterialFormat, string[]> = {
    pdf: ["image/", "video/", "audio/"],
    docx: ["image/", "video/", "audio/"],
    txt: ["image/", "video/", "audio/"],
    md: ["image/", "video/", "audio/"],
  };
  if (mime && mimesIncompativeis[formato].some((prefixo) => mime.startsWith(prefixo))) {
    throw new ErroImportacao(
      `O tipo do arquivo (${mime}) não corresponde a um ${ROTULO_FORMATO[formato]}.`,
    );
  }
}

/* ------------------------------------------------------------------ */
/* Extração por formato                                                */
/* ------------------------------------------------------------------ */

async function extrairTexto(arquivo: File): Promise<string> {
  const texto = await arquivo.text();
  return sanitizarTexto(texto);
}

async function extrairMarkdown(arquivo: File): Promise<string> {
  return extrairTexto(arquivo);
}

/**
 * Extração de texto de PDF com pdfjs-dist (carregado sob demanda).
 * O worker acompanha o bundle do Vite via import `?url`.
 */
async function extrairPdf(arquivo: File): Promise<string> {
  try {
    const pdfjs = await import("pdfjs-dist");
    const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
      .default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

    const dados = new Uint8Array(await arquivo.arrayBuffer());
    const tarefa = pdfjs.getDocument({ data: dados });
    const documento = await tarefa.promise;
    const partes: string[] = [];

    for (let numero = 1; numero <= documento.numPages; numero += 1) {
      const pagina = await documento.getPage(numero);
      const conteudo = await pagina.getTextContent();
      let textoPagina = "";
      for (const item of conteudo.items) {
        if ("str" in item) {
          textoPagina += item.str;
          if (item.hasEOL) textoPagina += "\n";
        }
      }
      if (textoPagina.trim().length > 0) {
        partes.push(textoPagina.trim());
      }
      pagina.cleanup();
    }
    await tarefa.destroy();

    if (partes.length === 0) {
      throw new ErroImportacao(
        "Nenhum texto encontrado neste PDF (provavelmente é digitalizado/imagem).",
      );
    }
    return sanitizarTexto(partes.join("\n\n"));
  } catch (erro) {
    if (erro instanceof ErroImportacao) throw erro;
    throw new ErroImportacao(
      "Não foi possível ler este PDF — o arquivo pode estar corrompido ou protegido por senha.",
    );
  }
}

/**
 * Extração de texto de DOCX com mammoth (carregado sob demanda).
 * O campo `browser` do mammoth remapeia os módulos de Node automaticamente
 * no build do Vite.
 */
async function extrairDocx(arquivo: File): Promise<string> {
  try {
    const mammoth = await import("mammoth");
    const buffer = await arquivo.arrayBuffer();
    const resultado = await mammoth.extractRawText({ arrayBuffer: buffer });
    const texto = resultado.value.trim();
    if (texto.length === 0) {
      throw new ErroImportacao("Nenhum texto encontrado neste DOCX.");
    }
    return sanitizarTexto(texto);
  } catch (erro) {
    if (erro instanceof ErroImportacao) throw erro;
    throw new ErroImportacao(
      "Não foi possível ler este DOCX — o arquivo pode estar corrompido.",
    );
  }
}

/**
 * Pipeline completo: identifica o formato, valida e extrai o texto.
 * Toda falha sai como ErroImportacao com mensagem pronta para a UI.
 */
export async function importarArquivo(arquivo: File): Promise<ResultadoImportacao> {
  const formato = formatoDoArquivo(arquivo.name);
  validarArquivo(arquivo, formato);

  let conteudo: string;
  switch (formato) {
    case "pdf":
      conteudo = await extrairPdf(arquivo);
      break;
    case "docx":
      conteudo = await extrairDocx(arquivo);
      break;
    case "txt":
      conteudo = await extrairTexto(arquivo);
      break;
    case "md":
      conteudo = await extrairMarkdown(arquivo);
      break;
  }

  return { formato, tamanhoBytes: arquivo.size, conteudo };
}
