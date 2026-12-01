import { useEffect } from "react";

/** Atualiza o título da aba para a página atual. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ACADEMIA 9`;
  }, [title]);
}
