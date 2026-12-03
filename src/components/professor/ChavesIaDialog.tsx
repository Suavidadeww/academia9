import { useEffect, useState } from "react";
import { KeyRound, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import type { ProvedorIa } from "@/types/domain";
import {
  removerChaveIa,
  salvarChaveIa,
  statusChavesIa,
} from "@/services/api/professor";

/**
 * Cadastro mínimo de chaves de IA (Parte 7) — antecipação exigida pelo
 * roadmap (a gestão completa entra na Parte 10). A chave é enviada apenas
 * por HTTPS à Function, que a cifra com AES-GCM + MASTER_KEY; o frontend
 * nunca reexibe a chave depois de salva — só o status por provedor.
 */

const ROTULOS: Record<ProvedorIa, string> = {
  gemini: "Gemini (Google AI)",
  groq: "Groq",
};

const PORTAIS: Record<ProvedorIa, string> = {
  gemini: "aistudio.google.com/app/apikey",
  groq: "console.groq.com/keys",
};

export function ChavesIaDialog({
  aberto,
  onClose,
  onAtualizado,
}: {
  aberto: boolean;
  onClose: () => void;
  /** Notifica a página pai quando o status das chaves muda. */
  onAtualizado: (provedores: ProvedorIa[]) => void;
}) {
  const [provedores, setProvedores] = useState<ProvedorIa[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [novoProvedor, setNovoProvedor] = useState<ProvedorIa>("gemini");
  const [chave, setChave] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [paraRemover, setParaRemover] = useState<ProvedorIa | null>(null);
  const [removendo, setRemovendo] = useState(false);

  const carregar = async () => {
    setCarregando(true);
    setErro(null);
    try {
      const status = await statusChavesIa();
      setProvedores(status.provedores);
      onAtualizado(status.provedores);
    } catch (falha) {
      setErro(
        falha instanceof Error ? falha.message : "Falha ao consultar as chaves.",
      );
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (aberto) {
      setChave("");
      setSucesso(null);
      void carregar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  const salvar = async () => {
    const valor = chave.trim();
    if (valor.length < 8 || valor.length > 256) {
      setErro("A chave deve ter entre 8 e 256 caracteres.");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      await salvarChaveIa(novoProvedor, valor);
      setChave("");
      setSucesso(`Chave do ${ROTULOS[novoProvedor]} salva e cifrada no servidor.`);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao salvar a chave.");
    } finally {
      setSalvando(false);
    }
  };

  const confirmarRemocao = async () => {
    if (!paraRemover) return;
    setRemovendo(true);
    try {
      await removerChaveIa(paraRemover);
      setParaRemover(null);
      setSucesso(`Chave do ${ROTULOS[paraRemover]} removida.`);
      await carregar();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Falha ao remover a chave.");
      setParaRemover(null);
    } finally {
      setRemovendo(false);
    }
  };

  return (
    <>
      <Modal
        aberto={aberto}
        titulo="Chaves de IA"
        onClose={onClose}
        largura="max-w-xl"
      >
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-fg-muted">
            As chaves são armazenadas apenas cifradas no servidor (AES-GCM com a
            MASTER_KEY da Cloudflare) e nunca voltam ao navegador. Cadastre a
            chave obtida no portal de cada provedor.
          </p>

          {carregando ? (
            <div className="flex items-center justify-center gap-3 py-4 text-sm text-fg-muted">
              <Spinner />
              Consultando chaves...
            </div>
          ) : (
            <ul className="space-y-2">
              {(Object.keys(ROTULOS) as ProvedorIa[]).map((provedor) => {
                const temChave = provedores.includes(provedor);
                return (
                  <li
                    key={provedor}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg-elev/60 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <KeyRound
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-fg">
                          {ROTULOS[provedor]}
                        </span>
                        <span className="text-xs text-fg-muted">
                          Portal: {PORTAIS[provedor]}
                        </span>
                      </span>
                    </div>
                    {temChave ? (
                      <span className="flex shrink-0 items-center gap-2">
                        <Badge variant="success">Cadastrada</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-400 hover:text-red-300"
                          onClick={() => setParaRemover(provedor)}
                          aria-label={`Remover chave do ${ROTULOS[provedor]}`}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </span>
                    ) : (
                      <Badge>Não cadastrada</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <form
            className="space-y-3 border-t border-line pt-4"
            onSubmit={(evento) => {
              evento.preventDefault();
              void salvar();
            }}
          >
            <Select
              label="Provedor"
              value={novoProvedor}
              onChange={(evento) =>
                setNovoProvedor(evento.target.value as ProvedorIa)
              }
            >
              <option value="gemini">Gemini (Google AI)</option>
              <option value="groq">Groq</option>
            </Select>
            <Input
              label="Chave de API"
              type="password"
              autoComplete="off"
              value={chave}
              onChange={(evento) => setChave(evento.target.value)}
              hint="Entre 8 e 256 caracteres. Não é possível reexibir depois de salvar."
            />
            {erro && (
              <p className="text-sm text-red-400" role="alert">
                {erro}
              </p>
            )}
            {sucesso && !erro && (
              <p className="text-sm text-emerald-400">{sucesso}</p>
            )}
            <div className="flex justify-end">
              <Button type="submit" loading={salvando}>
                Salvar chave
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      <ConfirmDialog
        aberto={paraRemover !== null}
        titulo="Remover chave de IA"
        mensagem={
          paraRemover
            ? `A chave do ${ROTULOS[paraRemover]} será apagada do banco e o Professor particular IA deixará de responder por este provedor. Para voltar a usar, cadastre outra chave.`
            : ""
        }
        rotuloConfirmar="Remover chave"
        carregando={removendo}
        onConfirmar={() => void confirmarRemocao()}
        onFechar={() => setParaRemover(null)}
      />
    </>
  );
}
