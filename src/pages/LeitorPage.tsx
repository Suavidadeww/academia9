import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  BookOpenText,
  ChevronLeft,
  LibraryBig,
  ListOrdered,
} from "lucide-react";
import { AnotacoesDaAula } from "@/components/leitor/AnotacoesDaAula";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { achatarTrilhas, carregarTrilha } from "@/services/supabase/cursos";
import type { AulaNaTrilha, CursoComTrilha } from "@/types/domain";
import { cn } from "@/utils/cn";

/**
 * Leitor de aulas (Parte 5): experiência de leitura longa em texto, com
 * navegação entre cursos, módulos e aulas, tipografia mobile-first e o
 * painel de anotações da aula corrente. Marcação de progresso fica na
 * Parte 6, tutoria com IA na Parte 7.
 */

export function LeitorPage() {
  const [trilhas, setTrilhas] = useState<CursoComTrilha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [parametros, setParametros] = useSearchParams();

  const aulaId = parametros.get("aula");

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setTrilhas(await carregarTrilha());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao carregar o acervo.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const sequencia = useMemo<AulaNaTrilha[]>(() => achatarTrilhas(trilhas), [trilhas]);
  const indiceAtual = sequencia.findIndex((item) => item.aula.id === aulaId);
  const corrente = indiceAtual >= 0 ? sequencia[indiceAtual] : null;

  // Sem aula selecionada, abre a primeira automaticamente (leitura direta).
  useEffect(() => {
    if (!carregando && !aulaId && sequencia.length > 0) {
      setParametros({ aula: sequencia[0].aula.id }, { replace: true });
    }
  }, [carregando, aulaId, sequencia, setParametros]);

  const irPara = (item: AulaNaTrilha) => {
    setParametros({ aula: item.aula.id });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selecionarCurso = (cursoId: string) => {
    const trilha = trilhas.find((item) => item.curso.id === cursoId);
    const primeiraAula = trilha?.modulos[0]?.aulas[0];
    if (primeiraAula) {
      irPara({ aula: primeiraAula, modulo: trilha.modulos[0], curso: trilha.curso });
    }
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
        <Spinner />
        Carregando acervo...
      </div>
    );
  }

  if (erro) {
    return (
      <Card className="border-red-500/40 p-5">
        <p className="text-sm text-red-400">{erro}</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => void carregar()}>
          Tentar novamente
        </Button>
      </Card>
    );
  }

  if (sequencia.length === 0) {
    return (
      <div className="animate-rise space-y-6">
        <header>
          <h1 className="text-xl font-bold text-fg sm:text-2xl">Leitor de aulas</h1>
          <p className="mt-1 text-sm text-fg-muted">
            Leitura focada, confortável no celular e no desktop — 100% texto.
          </p>
        </header>
        <EmptyState
          icon={BookOpenText}
          title="Nenhuma aula para ler ainda"
          description="Crie um curso com módulos e aulas (ou importe materiais para a Biblioteca) para começar a estudar por aqui."
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/cursos">
              <Button>Criar curso</Button>
            </Link>
            <Link to="/importar">
              <Button variant="secondary">
                <LibraryBig className="size-4" aria-hidden="true" />
                Importar material
              </Button>
            </Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  if (!corrente) {
    return (
      <EmptyState
        icon={BookOpenText}
        title="Aula não encontrada"
        description="A aula escolhida não existe mais (pode ter sido excluída). Selecione outra no acervo."
      >
        <Button onClick={() => irPara(sequencia[0])}>Abrir a primeira aula</Button>
      </EmptyState>
    );
  }

  const anterior = indiceAtual > 0 ? sequencia[indiceAtual - 1] : null;
  const proxima = indiceAtual < sequencia.length - 1 ? sequencia[indiceAtual + 1] : null;

  return (
    <div className="animate-rise space-y-5">
      {/* Seletores do acervo */}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Select
          label="Curso"
          value={corrente.curso.id}
          onChange={(evento) => selecionarCurso(evento.target.value)}
        >
          {trilhas.map((trilha) => (
            <option key={trilha.curso.id} value={trilha.curso.id}>
              {trilha.curso.title}
            </option>
          ))}
        </Select>
        <Select
          label="Aula"
          value={corrente.aula.id}
          onChange={(evento) => {
            const alvo = sequencia.find((item) => item.aula.id === evento.target.value);
            if (alvo) irPara(alvo);
          }}
        >
          {trilhas.map((trilha) =>
            trilha.modulos.map((modulo) => (
              <optgroup
                key={`${trilha.curso.id}-${modulo.id}`}
                label={`${trilha.curso.title} › ${modulo.title}`}
              >
                {modulo.aulas.map((aula) => (
                  <option key={aula.id} value={aula.id}>
                    {aula.position}. {aula.title}
                  </option>
                ))}
              </optgroup>
            )),
          )}
        </Select>
      </div>

      {/* Contexto da leitura */}
      <header className="space-y-2">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-fg-muted">
          <span>{corrente.curso.title}</span>
          <span aria-hidden="true">›</span>
          <span>{corrente.modulo.title}</span>
          <span aria-hidden="true">›</span>
          <Badge variant="primary">
            Aula {indiceAtual + 1} de {sequencia.length}
          </Badge>
        </nav>
        <h1 className="text-2xl font-bold text-fg sm:text-3xl">{corrente.aula.title}</h1>
      </header>

      {/* Conteúdo — coluna de leitura com largura confortável (~65-70ch) */}
      <Card className="mx-auto max-w-3xl p-6 sm:p-8">
        {corrente.aula.contentMd.trim().length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-bg-elev/40 px-4 py-6 text-center text-sm text-fg-muted">
            Esta aula ainda não tem conteúdo — escreva em{" "}
            <Link
              to={`/cursos/${corrente.curso.id}`}
              className="text-primary-lume hover:text-primary"
            >
              Meus cursos
            </Link>
            .
          </p>
        ) : (
          <MarkdownView conteudo={corrente.aula.contentMd} />
        )}
      </Card>

      {/* Navegação entre aulas */}
      <nav className="mx-auto flex max-w-3xl items-stretch justify-between gap-3">
        {anterior ? (
          <Button
            variant="secondary"
            className="min-w-0 flex-1 justify-start"
            onClick={() => irPara(anterior)}
          >
            <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
            <span className="flex min-w-0 flex-col items-start leading-tight">
              <span className="text-[10px] font-normal text-fg-muted">Anterior</span>
              <span className="truncate text-xs">{anterior.aula.title}</span>
            </span>
          </Button>
        ) : (
          <span className="flex-1" aria-hidden="true" />
        )}
        {proxima ? (
          <Button
            variant="secondary"
            className="min-w-0 flex-1 justify-end"
            onClick={() => irPara(proxima)}
          >
            <span className="flex min-w-0 flex-col items-end leading-tight">
              <span className="text-[10px] font-normal text-fg-muted">Próxima</span>
              <span className="truncate text-xs">{proxima.aula.title}</span>
            </span>
          </Button>
        ) : (
          <span className="flex-1" aria-hidden="true" />
        )}
      </nav>

      {/* Anotações da aula corrente */}
      <div className="mx-auto max-w-3xl">
        <AnotacoesDaAula aulaId={corrente.aula.id} />
      </div>

      <p
        className={cn(
          "mx-auto max-w-3xl text-center text-xs text-fg-muted",
          "flex items-center justify-center gap-1.5",
        )}
      >
        <ListOrdered className="size-3.5" aria-hidden="true" />
        A marcação de progresso e conclusão de aulas chega na Parte 6 do plano.
      </p>
    </div>
  );
}
