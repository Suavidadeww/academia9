import type { CategorySlug } from "@/types/domain";
import { comTraducao, cliente } from "./erros";

/**
 * Catálogo global de categorias profissionais (seed da Parte 2).
 * Escrita fica reservada a migrations; aqui só leitura.
 */

export interface Categoria {
  slug: CategorySlug;
  label: string;
}

interface CategoriaLinha {
  slug: string;
  label: string;
}

export async function listarCategorias(): Promise<Categoria[]> {
  const linhas = await comTraducao<CategoriaLinha[]>(() =>
    cliente()
      .from("categories")
      .select("slug, label")
      .order("label", { ascending: true }),
  );

  return (linhas as CategoriaLinha[]).map((linha) => ({
    slug: linha.slug as CategorySlug,
    label: linha.label,
  }));
}

/** Converte uma lista de categorias em mapa slug -> id, para associações. */
export async function mapaCategoriaId(): Promise<Map<CategorySlug, string>> {
  const linhas = await comTraducao(() =>
    cliente().from("categories").select("id, slug"),
  );
  return new Map(
    (linhas as { id: string; slug: string }[]).map((linha) => [
      linha.slug as CategorySlug,
      linha.id,
    ]),
  );
}
