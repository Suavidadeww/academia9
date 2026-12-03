import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  BookOpenText,
  CheckCircle2,
  ClipboardCheck,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import { ExercicioFormDialog } from "@/components/exercicios/ExercicioFormDialog";
import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import { usePageTitle } from "@/hooks/usePageTitle";
import {
  atualizarExercicio,
  criarExercicio,
  excluirExercicio,
  listarExercicios,
  registrarTentativa,
  resumoPorExercicio,
} from "@/services/supabase/exercicios";
import { achatarTrilhas, carregarTrilha } from "@/services/supabase/cursos";
import type {
  AulaNaTrilha,
  Exercise,
  ExercicioComResultado,
} from "@/types/domain";
import { cn } from "@/utils/cn";

/**
 * Exercícios e avaliações (Parte 6): criação de atividades por aula,
 * correção automática nas de múltipla escolha e autoavaliação orientada
 * (comparação com a resposta esperada) nas dissertativas — com histórico
 * de tentativas por exercício.
 */

const LETRAS = ["A", "B", "C", "D", "E", "F", "G", "H"];

interface ContextoExercicio {
  exercicio: ExercicioComResultado;
  trilha: AulaNaTrilha | null;
}

export function ExerciciosPage() {
  usePageTitle("Exercícios e avaliações");

  const [trilha, setTrilha] = useState<AulaNaTrilha[]>([]);
  const [exercicios, setExercicios] = useState<Exercise[]>([]);
  const [resumo, setResumo] = useState<
    Map<string, { tentativas: number; acertos: number; ultimaCorreta: boolean | null }>
  >(new Map());
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [cursoFiltro, setCursoFiltro] = useState("todos");

  // Resposta em andamento por exercício (múltipla escolha / dissertativa).
  const [selecionadas, setSelecionadas] = useState<Map<string, number>>(new Map());
  const [rascunhos, setRascunhos] = useState<Map<string, string>>(new Map());
  const [respondidas, setRespondidas] = useState<Map<string, boolean>>(new Map());
  const [mostrandoResposta, setMostrandoResposta] = useState<Set<string>>(new Set());

  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [emEdicao, setEmEdicao] = useState<Exercise | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Exercise | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [trilhas, lista, resumoTentativas] = await Promise.all([
        carregarTrilha(),
        listarExercicios(),
        resumoPorExercicio(),
      ]);
      setTrilha(achatarTrilhas(trilhas));
      setExercicios(lista);
      setResumo(resumoTentativas);
      setRespondidas(new Map());
      setMostrandoResposta(new Set());
    } catch (falha) {
      setErro(
        falha instanceof Error
          ? falha.message
          : "Falha ao carregar os exercícios.",
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  /** Lista enriquecida com resultado e contexto da trilha. */
  const itens = useMemo<ContextoExercicio[]>(() => {
    const porAula = new Map(trilha.map((item) => [item.aula.id, item]));
    return exercicios.map((exercicio) => {
      const contagens = resumo.get(exercicio.id) ?? {
        tentativas: 0,
        acertos: 0,
        ultimaCorreta: null,
      };
      return {
        exercicio: { ...exercicio, ...contagens },
        trilha: porAula.get(exercicio.lessonId) ?? null,
      };
    });
  }, [exercicios, resumo, trilha]);

  const cursosDisponiveis = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const item of trilha) {
      if (!vistos.has(item.curso.id)) vistos.set(item.curso.id, item.curso.title);
    }
    return [...vistos.entries()];
  }, [trilha]);

  const filtrados = useMemo(() => {
    if (cursoFiltro === "todos") return itens;
    return itens.filter((item) => item.trilha?.curso.id === cursoFiltro);
  }, [itens, cursoFiltro]);

  const salvarFormulario = async (dados: {
    lessonId: string;
    type: Exercise["type"];
    questionMd: string;
    options: string[];
    correctOption: number | null;
    answerMd: string | null;
    explanationMd: string | null;
  }) => {
    if (emEdicao) {
      await atualizarExercicio(emEdicao.id, {
        questionMd: dados.questionMd,
        options: dados.type === "multipla_escolha" ? dados.options : null,
        correctOption: dados.type === "multipla_escolha" ? dados.correctOption : null,
        answerMd: dados.answerMd,
        explanationMd: dados.explanationMd,
      });
    } else {
      await criarExercicio({
        lessonId: dados.lessonId,
        type: dados.type,
        questionMd: dados.questionMd,
        options: dados.type === "multipla_escolha" ? dados.options : null,
        correctOption: dados.type === "multipla_escolha" ? dados.correctOption : null,
        answerMd: dados.answerMd,
        explanationMd: dados.explanationMd,
      });
    }
    setDialogoAberto(false);
    setEmEdicao(null);
    await carregar();
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirExercicio(paraExcluir.id);
      setParaExcluir(null);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao excluir o exercício.");
    } finally {
      setExcluindo(false);
    }
  };

  const responderMultipla = async (exercicio: Exercise, opcao: number) => {
    if (respondidas.has(exercicio.id)) return;
    const correta = exercicio.correctOption === opcao;
    setSelecionadas((atual) => new Map(atual).set(exercicio.id, opcao));
    setRespondidas((atual) => new Map(atual).set(exercicio.id, correta));
    setResumo((atual) => {
      const anterior = atual.get(exercicio.id) ?? {
        tentativas: 0,
        acertos: 0,
        ultimaCorreta: null,
      };
      const novo = new Map(atual);
      novo.set(exercicio.id, {
        tentativas: anterior.tentativas + 1,
        acertos: anterior.acertos + (correta ? 1 : 0),
        ultimaCorreta: correta,
      });
      return novo;
    });
    try {
      await registrarTentativa({
        exerciseId: exercicio.id,
        selectedOption: opcao,
        answerMd: null,
        correct: correta,
      });
    } catch {
      // A correção permanece visível; o registro pode ser refeito ao recarregar.
    }
  };

  const autoavaliar = async (exercicio: Exercise, correta: boolean) => {
    const resposta = rascunhos.get(exercicio.id)?.trim() ?? "";
    setRespondidas((atual) => new Map(atual).set(exercicio.id, correta));
    setResumo((atual) => {
      const anterior = atual.get(exercicio.id) ?? {
        tentativas: 0,
        acertos: 0,
        ultimaCorreta: null,
      };
      const novo = new Map(atual);
      novo.set(exercicio.id, {
        tentativas: anterior.tentativas + 1,
        acertos: anterior.acertos + (correta ? 1 : 0),
        ultimaCorreta: correta,
      });
      return novo;
    });
    try {
      await registrarTentativa({
        exerciseId: exercicio.id,
        selectedOption: null,
        answerMd: resposta,
        correct: correta,
      });
    } catch {
      // Mesma tolerância acima.
    }
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
        <Spinner />
        Carregando exercícios...
      </div>
    );
  }

  return (
    <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-fg sm:text-2xl">
            Exercícios e avaliações
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            Atividades por aula, com correção automática e acompanhamento das tentativas.
          </p>
        </div>
        <Button
          onClick={() => {
            setEmEdicao(null);
            setDialogoAberto(true);
          }}
          disabled={trilha.length === 0}
        >
          <Plus className="size-4" aria-hidden="true" />
          Novo exercício
        </Button>
      </header>

      {erro && (
        <Card className="border-red-500/40 p-5">
          <p className="text-sm text-red-400">{erro}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void carregar()}>
            Tentar novamente
          </Button>
        </Card>
      )}

      {exercicios.length > 0 && cursosDisponiveis.length > 0 && (
        <Select
          label="Filtrar por curso"
          value={cursoFiltro}
          onChange={(evento) => setCursoFiltro(evento.target.value)}
          className="max-w-md"
        >
          <option value="todos">Todos os cursos</option>
          {cursosDisponiveis.map(([id, titulo]) => (
            <option key={id} value={id}>
              {titulo}
            </option>
          ))}
        </Select>
      )}

      {exercicios.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Nenhum exercício ainda"
          description={
            trilha.length === 0
              ? "Os exercícios ficam vinculados a aulas — crie um curso com módulos e aulas primeiro."
              : "Crie o primeiro exercício vinculando a uma aula do seu acervo: múltipla escolha tem correção automática; dissertativa usa autoavaliação comparando com a resposta esperada."
          }
        >
          <Link to="/cursos">
            <Button>
              <BookOpenText className="size-4" aria-hidden="true" />
              Ir para Meus cursos
            </Button>
          </Link>
        </EmptyState>
      ) : filtrados.length === 0 ? (
        <p className="py-10 text-center text-sm text-fg-muted">
          Nenhum exercício no curso selecionado.
        </p>
      ) : (
        <ul className="space-y-4">
          {filtrados.map(({ exercicio, trilha: contexto }) => (
            <li key={exercicio.id}>
              <Card className="p-5">
                {/* Contexto e ações */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-fg-muted">
                    {contexto ? (
                      <>
                        <BookOpenText className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span className="truncate">
                          {contexto.curso.title} › {contexto.modulo.title} ›{" "}
                          <span className="font-medium text-fg">{contexto.aula.title}</span>
                        </span>
                      </>
                    ) : (
                      <span>Aula removida do acervo</span>
                    )}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="primary">
                      {exercicio.type === "multipla_escolha"
                        ? "Múltipla escolha"
                        : "Dissertativa"}
                    </Badge>
                    {exercicio.tentativas > 0 && (
                      <Badge variant={exercicio.ultimaCorreta ? "success" : "neutral"}>
                        {exercicio.acertos}/{exercicio.tentativas} acertos
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEmEdicao(exercicio);
                        setDialogoAberto(true);
                      }}
                      aria-label="Editar exercício"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300"
                      onClick={() => setParaExcluir(exercicio)}
                      aria-label="Excluir exercício"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {/* Enunciado */}
                <MarkdownView conteudo={exercicio.questionMd} className="text-sm" />

                {/* Resposta — múltipla escolha */}
                {exercicio.type === "multipla_escolha" && exercicio.options && (
                  <div className="mt-4 space-y-2">
                    {exercicio.options.map((opcao, indice) => {
                      const escolhida = selecionadas.get(exercicio.id);
                      const respondida = respondidas.has(exercicio.id);
                      const estaCorreta = indice === exercicio.correctOption;
                      return (
                        <button
                          key={indice}
                          type="button"
                          disabled={respondida}
                          onClick={() => void responderMultipla(exercicio, indice)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                            "disabled:cursor-default",
                            respondida && estaCorreta
                              ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                              : respondida && escolhida === indice && !estaCorreta
                                ? "border-red-500/50 bg-red-500/10 text-red-300"
                                : respondida
                                  ? "border-line bg-bg-elev/40 text-fg-muted"
                                  : "border-line bg-bg-elev/60 text-fg hover:border-primary/60 hover:bg-primary/5",
                          )}
                        >
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-xs font-semibold">
                            {LETRAS[indice]}
                          </span>
                          <span className="min-w-0 flex-1">{opcao}</span>
                          {respondida && estaCorreta && (
                            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                          )}
                          {respondida && escolhida === indice && !estaCorreta && (
                            <XCircle className="size-4 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                    {respondidas.has(exercicio.id) && (
                      <p
                        className={cn(
                          "flex items-center gap-1.5 text-sm font-medium",
                          respondidas.get(exercicio.id)
                            ? "text-emerald-400"
                            : "text-red-400",
                        )}
                      >
                        {respondidas.get(exercicio.id) ? (
                          <>
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Correto!
                          </>
                        ) : (
                          <>
                            <XCircle className="size-4" aria-hidden="true" />
                            Não foi desta vez — a correta está destacada.
                          </>
                        )}
                      </p>
                    )}
                  </div>
                )}

                {/* Resposta — dissertativa */}
                {exercicio.type === "dissertativa" && (
                  <div className="mt-4 space-y-3">
                    {!respondidas.has(exercicio.id) ? (
                      <>
                        <Textarea
                          label="Sua resposta"
                          value={rascunhos.get(exercicio.id) ?? ""}
                          rows={4}
                          onChange={(evento) =>
                            setRascunhos((atual) =>
                              new Map(atual).set(exercicio.id, evento.target.value),
                            )
                          }
                          hint="Responda antes de comparar com a resposta esperada."
                        />
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setMostrandoResposta((atual) => {
                              const novo = new Set(atual);
                              novo.add(exercicio.id);
                              return novo;
                            })
                          }
                        >
                          <ListChecks className="size-3.5" aria-hidden="true" />
                          Mostrar resposta esperada
                        </Button>
                      </>
                    ) : (
                      <p
                        className={cn(
                          "flex items-center gap-1.5 text-sm font-medium",
                          respondidas.get(exercicio.id) ? "text-emerald-400" : "text-red-400",
                        )}
                      >
                        {respondidas.get(exercicio.id) ? (
                          <>
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Registrado como acerto.
                          </>
                        ) : (
                          <>
                            <XCircle className="size-4" aria-hidden="true" />
                            Registrado como erro — volte a esta aula para reforçar o conteúdo.
                          </>
                        )}
                      </p>
                    )}

                    {mostrandoResposta.has(exercicio.id) && exercicio.answerMd && (
                      <Card className="border-line-primary bg-primary/5 p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-primary-lume">
                          Resposta esperada
                        </h4>
                        <MarkdownView conteudo={exercicio.answerMd} className="mt-2 text-sm" />
                        {!respondidas.has(exercicio.id) && (
                          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                            <Button size="sm" onClick={() => void autoavaliar(exercicio, true)}>
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              Acertei
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-400 hover:text-red-300"
                              onClick={() => void autoavaliar(exercicio, false)}
                            >
                              <XCircle className="size-3.5" aria-hidden="true" />
                              Errei
                            </Button>
                          </div>
                        )}
                      </Card>
                    )}
                  </div>
                )}

                {/* Explicação após responder */}
                {respondidas.has(exercicio.id) && exercicio.explanationMd && (
                  <Card className="mt-4 border-line bg-bg-elev/40 p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                      Explicação
                    </h4>
                    <MarkdownView conteudo={exercicio.explanationMd} className="mt-2 text-sm" />
                  </Card>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ExercicioFormDialog
        aberto={dialogoAberto}
        aulas={trilha}
        emEdicao={emEdicao}
        onClose={() => {
          setDialogoAberto(false);
          setEmEdicao(null);
        }}
        onSalvar={salvarFormulario}
      />

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir exercício"
        mensagem="O exercício será removido definitivamente, junto do histórico de tentativas registradas por ele. As aulas e os cursos permanecem intactos."
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onFechar={() => setParaExcluir(null)}
      />
    </div>
  );
}
