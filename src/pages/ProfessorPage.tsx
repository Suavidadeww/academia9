import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Eraser,
  GraduationCap,
  KeyRound,
  MessageSquarePlus,
  Send,
  Trash2,
} from "lucide-react";
import { ChavesIaDialog } from "@/components/professor/ChavesIaDialog";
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
  conversarComProfessor,
  statusChavesIa,
} from "@/services/api/professor";
import { achatarTrilhas, carregarTrilha } from "@/services/supabase/cursos";
import {
  criarConversa,
  excluirConversa,
  listarConversas,
  listarMensagens,
  salvarMensagem,
} from "@/services/supabase/tutor";
import type {
  AulaNaTrilha,
  MensagemIa,
  ProvedorIa,
  TutorConversation,
  TutorMessage,
} from "@/types/domain";
import { cn } from "@/utils/cn";

/**
 * Professor particular com IA (Parte 7): tutoria conversacional com Gemini
 * ou Groq, com o conteúdo de uma aula do acervo como contexto. As conversas
 * ficam salvas no histórico (Supabase, RLS); a chamada à IA acontece na
 * Function `/api/ia/tutor` — a chave de API nunca passa pelo navegador
 * depois de cadastrada.
 */

const ROTULOS_PROVEDOR: Record<ProvedorIa, string> = {
  gemini: "Gemini",
  groq: "Groq",
};

export function ProfessorPage() {
  usePageTitle("Professor particular IA");

  const [trilha, setTrilha] = useState<AulaNaTrilha[]>([]);
  const [conversas, setConversas] = useState<TutorConversation[]>([]);
  const [conversaId, setConversaId] = useState<string | null>(null);
  const [mensagens, setMensagens] = useState<TutorMessage[]>([]);

  const [provedor, setProvedor] = useState<ProvedorIa>("gemini");
  const [provedoresComChave, setProvedoresComChave] = useState<ProvedorIa[]>([]);

  const [contextoAulaId, setContextoAulaId] = useState("");
  const [entrada, setEntrada] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMensagens, setCarregandoMensagens] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [chavesAberto, setChavesAberto] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<TutorConversation | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const fimDaLista = useRef<HTMLDivElement>(null);

  /** Verifica quais provedores têm chave cadastrada (metadados, sem a chave). */
  const checarChaves = useCallback(async () => {
    try {
      const status = await statusChavesIa();
      setProvedoresComChave(status.provedores);
      if (status.provedores.length > 0 && !status.provedores.includes(provedor)) {
        setProvedor(status.provedores[0]);
      }
    } catch {
      // Sem chave ou backend indisponível: a página segue com o aviso.
      setProvedoresComChave([]);
    }
  }, [provedor]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [trilhas, listaConversas] = await Promise.all([
        carregarTrilha(),
        listarConversas(),
      ]);
      setTrilha(achatarTrilhas(trilhas));
      setConversas(listaConversas);
      await checarChaves();
    } catch (falha) {
      setErro(
        falha instanceof Error ? falha.message : "Falha ao carregar o Professor IA.",
      );
    } finally {
      setCarregando(false);
    }
  }, [checarChaves]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Carrega as mensagens ao trocar de conversa.
  useEffect(() => {
    if (!conversaId) {
      setMensagens([]);
      return;
    }
    setCarregandoMensagens(true);
    listarMensagens(conversaId)
      .then((lista) => setMensagens(lista))
      .catch((falha) =>
        setErro(
          falha instanceof Error ? falha.message : "Falha ao carregar a conversa.",
        ),
      )
      .finally(() => setCarregandoMensagens(false));
  }, [conversaId]);

  // Rola para o fim quando novas mensagens chegam.
  useEffect(() => {
    fimDaLista.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensagens, enviando]);

  const conversaAtual = conversas.find((c) => c.id === conversaId) ?? null;
  const contextoAtual = useMemo(
    () => trilha.find((item) => item.aula.id === (conversaAtual?.lessonId ?? contextoAulaId)) ?? null,
    [trilha, conversaAtual, contextoAulaId],
  );

  const chaveDisponivel = provedoresComChave.includes(provedor);

  const enviar = async () => {
    const pergunta = entrada.trim();
    if (!pergunta || enviando) return;
    if (!chaveDisponivel) {
      setChavesAberto(true);
      return;
    }

    setEnviando(true);
    setErro(null);
    try {
      let conversa = conversaAtual;
      let historico: MensagemIa[] = mensagens.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      if (!conversa) {
        // Nova conversa: título derivado da primeira pergunta.
        conversa = await criarConversa({
          title: pergunta.slice(0, 80),
          provider: provedor,
          lessonId: contextoAulaId || null,
          materialId: null,
        });
        setConversas((atual) => [conversa as TutorConversation, ...atual]);
        setConversaId(conversa.id);
        historico = [];
      }

      const salva = await salvarMensagem(conversa.id, "user", pergunta);
      setMensagens((atual) => [...atual, salva]);
      historico = [...historico, { role: "user", content: pergunta }];
      setEntrada("");

      const contexto = contextoAtual
        ? {
            titulo: `${contextoAtual.curso.title} › ${contextoAtual.modulo.title} › ${contextoAtual.aula.title}`,
            conteudoMd:
              contextoAtual.aula.contentMd.trim().length > 0
                ? contextoAtual.aula.contentMd
                : contextoAtual.aula.title,
          }
        : null;

      let resposta: string;
      try {
        resposta = await conversarComProfessor({
          provider: provedor,
          mensagens: historico,
          contexto,
        });
      } catch (falha) {
        // A pergunta já foi salva: mostra o erro sem perder a mensagem.
        setErro(
          falha instanceof Error
            ? falha.message.replace(/^A API respondeu com status \d+\.\s*/i, "")
            : "Falha na chamada à IA.",
        );
        return;
      }

      const respostaSalva = await salvarMensagem(conversa.id, "assistant", resposta);
      setMensagens((atual) => [...atual, respostaSalva]);
    } catch (falha) {
      setErro(
        falha instanceof Error ? falha.message : "Falha ao enviar a mensagem.",
      );
    } finally {
      setEnviando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirConversa(paraExcluir.id);
      if (conversaId === paraExcluir.id) setConversaId(null);
      setConversas((atual) => atual.filter((c) => c.id !== paraExcluir.id));
      setParaExcluir(null);
    } catch (falha) {
      setErro(
        falha instanceof Error ? falha.message : "Falha ao excluir a conversa.",
      );
    } finally {
      setExcluindo(false);
    }
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
        <Spinner />
        Carregando o Professor IA...
      </div>
    );
  }

  return (
    <div className="animate-rise space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-fg sm:text-2xl">
            Professor particular IA
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            Tire dúvidas sobre o que você está estudando — com a chave guardada
            de forma criptografada no servidor.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setChavesAberto(true)}>
          <KeyRound className="size-4" aria-hidden="true" />
          Chaves de IA
        </Button>
      </header>

      {/* Conversas salvas */}
      {conversas.length > 0 && (
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              label="Conversa"
              value={conversaId ?? ""}
              onChange={(evento) =>
                setConversaId(evento.target.value === "" ? null : evento.target.value)
              }
              className="min-w-0 flex-1"
            >
              <option value="">Nova conversa</option>
              {conversas.map((conversa) => (
                <option key={conversa.id} value={conversa.id}>
                  {conversa.title}
                </option>
              ))}
            </Select>
            {conversaAtual && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-5 text-red-400 hover:text-red-300"
                onClick={() => setParaExcluir(conversaAtual)}
                aria-label="Excluir conversa"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Excluir conversa
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Configurações da conversa corrente */}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Select
          label="Provedor de IA"
          value={provedor}
          onChange={(evento) => setProvedor(evento.target.value as ProvedorIa)}
        >
          {(Object.keys(ROTULOS_PROVEDOR) as ProvedorIa[]).map((p) => (
            <option key={p} value={p}>
              {ROTULOS_PROVEDOR[p]}
              {provedoresComChave.includes(p) ? "" : " (sem chave)"}
            </option>
          ))}
        </Select>
        <Select
          label="Contexto de estudo (opcional)"
          value={conversaAtual ? (conversaAtual.lessonId ?? "") : contextoAulaId}
          disabled={conversaAtual !== null}
          onChange={(evento) => setContextoAulaId(evento.target.value)}
          hint={
            conversaAtual
              ? "Conversas salvas mantêm a aula do início — para mudar, comece uma nova conversa."
              : "As respostas usam preferencialmente o conteúdo da aula escolhida."
          }
        >
          <option value="">Sem contexto — conversa livre</option>
          {trilha.map((item) => (
            <option key={item.aula.id} value={item.aula.id}>
              {item.curso.title} › {item.modulo.title} › {item.aula.title}
            </option>
          ))}
        </Select>
      </div>

      {/* Aviso de chave ausente */}
      {!chaveDisponivel && (
        <Card className="border-primary/40 bg-primary/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <GraduationCap className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-fg">
                  Nenhuma chave cadastrada para o {ROTULOS_PROVEDOR[provedor]}
                </p>
                <p className="mt-1 text-xs text-fg-muted">
                  A chave é obtida no portal do provedor e armazenada apenas
                  cifrada no servidor — nunca volta ao navegador nem vai para o
                  histórico do aplicativo.
                </p>
              </div>
            </div>
            <Button onClick={() => setChavesAberto(true)}>
              <KeyRound className="size-4" aria-hidden="true" />
              Cadastrar chave
            </Button>
          </div>
        </Card>
      )}

      {erro && (
        <Card className="border-red-500/40 p-4">
          <p className="text-sm text-red-400">{erro}</p>
        </Card>
      )}

      {/* Área do chat */}
      <Card className="flex min-h-[420px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
          {carregandoMensagens ? (
            <div className="flex items-center justify-center gap-3 py-10 text-sm text-fg-muted">
              <Spinner />
              Carregando conversa...
            </div>
          ) : mensagens.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl border border-line-primary bg-primary/10 text-primary-lume shadow-glow-sm">
                <GraduationCap className="size-6" aria-hidden="true" />
              </span>
              <Badge variant="primary">Professor Particular — ACADEMIA 9</Badge>
              <p className="max-w-md text-sm leading-relaxed text-fg-muted">
                {contextoAtual
                  ? `Pergunte à vontade sobre "Aula: ${contextoAtual.aula.title}". As respostas usam o conteúdo da aula como base.`
                  : "Faça uma pergunta sobre gestão, liderança ou qualquer conteúdo do seu estudo. Escolha uma aula acima para respostas ancoradas no seu material."}
              </p>
            </div>
          ) : (
            mensagens.map((mensagem) => (
              <div
                key={mensagem.id}
                className={cn(
                  "flex w-full",
                  mensagem.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] rounded-2xl border px-4 py-3 sm:max-w-[75%]",
                    mensagem.role === "user"
                      ? "border-primary/40 bg-primary/10"
                      : "border-line bg-bg-elev/60",
                  )}
                >
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-fg-muted">
                    {mensagem.role === "user" ? "Você" : "Professor"}
                  </span>
                  {mensagem.role === "user" ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg">
                      {mensagem.content}
                    </p>
                  ) : (
                    <MarkdownView conteudo={mensagem.content} className="text-sm" />
                  )}
                </div>
              </div>
            ))
          )}
          {enviando && (
            <div className="flex items-center gap-3 text-sm text-fg-muted">
              <Spinner className="size-4" />
              O professor está pensando...
            </div>
          )}
          <div ref={fimDaLista} />
        </div>

        {/* Entrada */}
        <div className="border-t border-line px-4 py-3 sm:px-6">
          <div className="flex items-end gap-2">
            <Textarea
              label="Sua pergunta"
              value={entrada}
              rows={2}
              className="min-w-0 flex-1 resize-none"
              onChange={(evento) => setEntrada(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter" && !evento.shiftKey) {
                  evento.preventDefault();
                  void enviar();
                }
              }}
            />
            <Button
              className="mb-0.5"
              onClick={() => void enviar()}
              loading={enviando}
              disabled={entrada.trim().length === 0}
              aria-label="Enviar mensagem"
            >
              <Send className="size-4" aria-hidden="true" />
              Enviar
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-fg-muted">
            Enter envia · Shift+Enter quebra linha · resposta em Markdown ·{" "}
            {mensagens.length > 0 && (
              <button
                type="button"
                className="inline-flex items-center gap-1 underline decoration-dotted hover:text-fg"
                onClick={() => setConversaId(null)}
              >
                <Eraser className="size-3" aria-hidden="true" />
                iniciar nova conversa
              </button>
            )}
            {mensagens.length === 0 && conversas.length === 0 && (
              <span className="inline-flex items-center gap-1">
                <MessageSquarePlus className="size-3" aria-hidden="true" />
                a conversa é salva automaticamente
              </span>
            )}
          </p>
        </div>
      </Card>

      {/* Estado de orientação sem acervo */}
      {trilha.length === 0 && (
        <EmptyState
          icon={GraduationCap}
          title="Dica: crie aulas para respostas ancoradas no seu conteúdo"
          description="O Professor IA responde mesmo sem contexto, mas escolher uma aula faz as respostas partirem do SEU material de estudo."
        >
          <Button variant="secondary" onClick={() => (window.location.href = "/cursos")}>
            Ir para Meus cursos
          </Button>
        </EmptyState>
      )}

      <ChavesIaDialog
        aberto={chavesAberto}
        onClose={() => setChavesAberto(false)}
        onAtualizado={(provedores) => {
          setProvedoresComChave(provedores);
          if (provedores.length > 0 && !provedores.includes(provedor)) {
            setProvedor(provedores[0]);
          }
        }}
      />

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir conversa"
        mensagem="A conversa e todas as mensagens dela serão removidas definitivamente do histórico."
        carregando={excluindo}
        onConfirmar={() => void confirmarExclusao()}
        onFechar={() => setParaExcluir(null)}
      />
    </div>
  );
}
