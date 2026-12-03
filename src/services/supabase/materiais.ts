import type { Material, MaterialFormat } from "@/types/domain";
import { comTraducao, comTraducaoMutacao, cliente } from "./erros";

/**
 * Materiais da Biblioteca (Parte 4): texto extraído dos arquivos importados
 * (PDF, DOCX, TXT e Markdown). O arquivo original não é armazenado — apenas
 * o texto já validado e sanitizado (ver src/utils/importacao.ts).
 */

interface LinhaMaterial {
  id: string;
  title: string;
  source_format: string;
  size_bytes: number | string;
  content_md: string;
  created_at: string;
  updated_at: string;
}

function paraMaterial(linha: LinhaMaterial): Material {
  return {
    id: linha.id,
    title: linha.title,
    format: linha.source_format as MaterialFormat,
    sizeBytes: Number(linha.size_bytes) || 0,
    contentMd: linha.content_md,
    createdAt: linha.created_at,
    updatedAt: linha.updated_at,
  };
}

export async function listarMateriais(): Promise<Material[]> {
  const linhas = await comTraducao<LinhaMaterial[]>(() =>
    cliente()
      .from("materials")
      .select("id, title, source_format, size_bytes, content_md, created_at, updated_at")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
  );
  return linhas.map(paraMaterial);
}

export interface DadosMaterial {
  title: string;
  format: MaterialFormat;
  sizeBytes: number;
  contentMd: string;
}

export async function criarMaterial(dados: DadosMaterial): Promise<Material> {
  const linha = await comTraducao<LinhaMaterial>(
    () =>
      cliente()
        .from("materials")
        .insert({
          title: dados.title,
          source_format: dados.format,
          size_bytes: dados.sizeBytes,
          content_md: dados.contentMd,
        })
        .select("id, title, source_format, size_bytes, content_md, created_at, updated_at")
        .single(),
  );
  return paraMaterial(linha);
}

export interface EdicaoMaterial {
  title: string;
  contentMd: string;
}

export async function atualizarMaterial(
  id: string,
  dados: EdicaoMaterial,
): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente()
      .from("materials")
      .update({ title: dados.title, content_md: dados.contentMd })
      .eq("id", id),
  );
}

/** Exclusão definitiva do material (a lixeira com restauração entra na Parte 10). */
export async function excluirMaterial(id: string): Promise<void> {
  await comTraducaoMutacao(() =>
    cliente().from("materials").delete().eq("id", id),
  );
}
