import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type {
  AulaNaTrilha,
  Exercise,
  ExerciseType,
} from "@/types/domain";

/**
 * Formulário de criação/edição de exercícios (Parte 6). Criação exige aula
 * vinculada (da trilha curso > módulo > aula); edição mantém tipo e vínculo.
 * Múltipla escolha: 2 a 8 opções + opção correta. Dissertativa: resposta
 * esperada para a autoavaliação. Explicação é opcional nos dois casos.
 */

export interface DadosFormularioExercicio {
  lessonId: string;
  type: ExerciseType;
  questionMd: string;
  options: string[];
  correctOption: number | null;
  answerMd: string | null;
  explanationMd: string | null;
}

export interface ExercicioFormDialogProps {
  aberto: boolean;
  /** Aulas disponíveis (trilha achatada) para vincular na criação. */
  aulas: AulaNaTrilha[];
  emEdicao: Exercise | null;
  onClose: () => void;
  onSalvar: (dados: DadosFormularioExercicio) => Promise<void>;
}

export function ExercicioFormDialog({
  aberto,
  aulas,
  emEdicao,
  onClose,
  onSalvar,
}: ExercicioFormDialogProps) {
  const [aulaId, setAulaId] = useState("");
  const [tipo, setTipo] = useState<ExerciseType>("multipla_escolha");
  const [enunciado, setEnunciado] = useState("");
  const [opcoes, setOpcoes] = useState<string[]>(["", "", "", ""]);
  const [correta, setCorreta] = useState<number | null>(null);
  const [respostaEsperada, setRespostaEsperada] = useState("");
  const [explicacao, setExplicacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Preenche o formulário quando abre (edição) ou limpa (criação).
  useEffect(() => {
    if (!aberto) return;
    setErro(null);
    if (emEdicao) {
      setAulaId(emEdicao.lessonId);
      setTipo(emEdicao.type);
      setEnunciado(emEdicao.questionMd);
      setOpcoes(emEdicao.options ?? ["", "", "", ""]);
      setCorreta(emEdicao.correctOption);
      setRespostaEsperada(emEdicao.answerMd ?? "");
      setExplicacao(emEdicao.explanationMd ?? "");
    } else {
      setAulaId(aulas[0]?.aula.id ?? "");
      setTipo("multipla_escolha");
      setEnunciado("");
      setOpcoes(["", "", "", ""]);
      setCorreta(null);
      setRespostaEsperada("");
      setExplicacao("");
    }
  }, [aberto, emEdicao, aulas]);

  const opcoesPreenchidas = useMemo(
    () => opcoes.map((texto) => texto.trim()).filter((texto) => texto.length > 0),
    [opcoes],
  );

  const salvar = async () => {
    const pergunta = enunciado.trim();
    if (!pergunta) {
      setErro("O enunciado não pode ficar vazio.");
      return;
    }
    if (pergunta.length > 10000) {
      setErro("O enunciado excede 10.000 caracteres.");
      return;
    }
    if (tipo === "multipla_escolha") {
      if (opcoesPreenchidas.length < 2 || opcoesPreenchidas.length > 8) {
        setErro("Preencha de 2 a 8 opções, deixando as sobras em branco.");
        return;
      }
      if (correta === null || correta < 0 || correta >= opcoesPreenchidas.length) {
        setErro("Marque qual opção é a correta.");
        return;
      }
    } else {
      if (respostaEsperada.trim().length === 0) {
        setErro("A resposta esperada orienta a autoavaliação — preencha-a.");
        return;
      }
      if (respostaEsperada.length > 20000) {
        setErro("A resposta esperada excede 20.000 caracteres.");
        return;
      }
    }

    setSalvando(true);
    setErro(null);
    try {
      await onSalvar({
        lessonId: aulaId,
        type: tipo,
        questionMd: pergunta,
        options: tipo === "multipla_escolha" ? opcoesPreenchidas : [],
        correctOption: tipo === "multipla_escolha" ? correta : null,
        answerMd: tipo === "dissertativa" ? respostaEsperada.trim() : null,
        explanationMd: explicacao.trim().length > 0 ? explicacao.trim() : null,
      });
      onClose();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao salvar o exercício.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      aberto={aberto}
      titulo={emEdicao ? "Editar exercício" : "Novo exercício"}
      onClose={onClose}
      largura="max-w-2xl"
    >
      <form
        className="space-y-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvar();
        }}
      >
        {emEdicao ? (
          <p className="rounded-lg border border-line bg-bg-elev/60 px-3 py-2 text-xs text-fg-muted">
            A aula vinculada e o tipo do exercício ficam fixos na edição —
            exclua e crie outro caso precise mudá-los.
          </p>
        ) : (
          <Select
            label="Aula vinculada"
            value={aulaId}
            onChange={(evento) => setAulaId(evento.target.value)}
          >
            {aulas.length === 0 ? (
              <option value="">Nenhuma aula disponível</option>
            ) : (
              aulas.map((item) => (
                <option key={item.aula.id} value={item.aula.id}>
                  {item.curso.title} › {item.modulo.title} › {item.aula.title}
                </option>
              ))
            )}
          </Select>
        )}

        <Select
          label="Tipo de exercício"
          value={tipo}
          disabled={emEdicao !== null}
          onChange={(evento) => {
            setTipo(evento.target.value as ExerciseType);
            setErro(null);
          }}
        >
          <option value="multipla_escolha">Múltipla escolha (correção automática)</option>
          <option value="dissertativa">Dissertativa (autoavaliação com resposta esperada)</option>
        </Select>

        <Textarea
          label="Enunciado (Markdown)"
          value={enunciado}
          rows={4}
          onChange={(evento) => setEnunciado(evento.target.value)}
          hint="Texto simples com negrito e listas são aceitos."
        />

        {tipo === "multipla_escolha" ? (
          <div className="space-y-3">
            {opcoes.map((texto, indice) => (
              <div key={indice} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="opcao-correta"
                  checked={correta === indice}
                  onChange={() => setCorreta(indice)}
                  aria-label={`Opção ${indice + 1} é a correta`}
                  className="size-4 shrink-0 accent-[#A855F7]"
                />
                <Input
                  label={`Opção ${indice + 1}`}
                  value={texto}
                  onChange={(evento) => {
                    const novas = [...opcoes];
                    novas[indice] = evento.target.value;
                    setOpcoes(novas);
                  }}
                  className="flex-1"
                />
              </div>
            ))}
            <p className="text-xs text-fg-muted">
              Marque o círculo da opção correta. Opções em branco são descartadas (2 a 8 no total).
            </p>
          </div>
        ) : (
          <Textarea
            label="Resposta esperada (para a autoavaliação)"
            value={respostaEsperada}
            rows={4}
            onChange={(evento) => setRespostaEsperada(evento.target.value)}
            hint="Exibida após você responder, para comparar e marcar acerto ou erro."
          />
        )}

        <Textarea
          label="Explicação (opcional)"
          value={explicacao}
          rows={3}
          onChange={(evento) => setExplicacao(evento.target.value)}
          hint="Apresentada junto do resultado da correção."
        />

        {erro && (
          <p className="text-sm text-red-400" role="alert">
            {erro}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" type="button" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" loading={salvando}>
            {emEdicao ? "Salvar" : "Criar exercício"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
