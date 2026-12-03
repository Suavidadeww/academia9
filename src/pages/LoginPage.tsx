import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import {
  CheckCircle2,
  LogIn,
  UserPlus,
} from "lucide-react";
import { SupabaseNaoConfigurado } from "@/components/SupabaseNaoConfigurado";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/ui/Logo";
import { Spinner } from "@/components/ui/Spinner";
import { useSessao } from "@/contexts/SessaoContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/utils/cn";

type ModoFormulario = "entrar" | "criar";

interface ErrosFormulario {
  email?: string;
  senha?: string;
  confirmar?: string;
}

const PADRAO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MINIMA = 8;

/**
 * Porta de entrada da plataforma (Parte 3): entrar e criar conta com
 * e-mail/senha no Supabase Auth. Todo o restante do app fica atrás de
 * RequireAuth — sem sessão válida, só esta página e o 404 ficam acessíveis.
 */
export function LoginPage() {
  usePageTitle("Entrar");
  const { status, entrar, cadastrar } = useSessao();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { de?: string } | null)?.de ?? "/dashboard";

  const [modoForm, setModoForm] = useState<ModoFormulario>("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erros, setErros] = useState<ErrosFormulario>({});
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (status === "verificando") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-8" label="Verificando sessão" />
      </div>
    );
  }

  // Já autenticado não vê o formulário: volta para o destino pretendido.
  if (status === "autenticado") {
    return <Navigate to={destino} replace />;
  }

  // Sem credenciais no ambiente: tela honesta compartilhada com o RequireAuth.
  if (status === "nao_configurado") {
    return <SupabaseNaoConfigurado />;
  }

  function validar(): boolean {
    const novos: ErrosFormulario = {};
    if (!PADRAO_EMAIL.test(email.trim())) novos.email = "Informe um e-mail válido.";
    if (modoForm === "criar" && senha.length < SENHA_MINIMA)
      novos.senha = `A senha deve ter pelo menos ${SENHA_MINIMA} caracteres.`;
    else if (senha.length === 0) novos.senha = "Informe a senha.";
    if (modoForm === "criar" && confirmar !== senha)
      novos.confirmar = "As senhas não coincidem.";
    setErros(novos);
    return Object.keys(novos).length === 0;
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErroServidor(null);
    setAviso(null);
    if (!validar()) return;

    setEnviando(true);
    try {
      if (modoForm === "entrar") {
        await entrar(email.trim(), senha);
        navigate(destino, { replace: true });
      } else {
        const resultado = await cadastrar(email.trim(), senha);
        if (resultado === "autenticado") {
          navigate(destino, { replace: true });
        } else {
          setAviso(
            "Conta criada! Confirme o e-mail enviado pelo Supabase e depois volte aqui para entrar.",
          );
          setModoForm("entrar");
          setConfirmar("");
        }
      }
    } catch (erro) {
      setErroServidor(
        erro instanceof Error ? erro.message : "Erro inesperado. Tente novamente.",
      );
    } finally {
      setEnviando(false);
    }
  }

  function trocarModo(novo: ModoFormulario) {
    setModoForm(novo);
    setErros({});
    setErroServidor(null);
    setAviso(null);
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        <Card className="animate-rise p-6">
          <h1 className="text-lg font-bold text-fg">
            {modoForm === "entrar" ? "Entrar na plataforma" : "Criar sua conta"}
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            {modoForm === "entrar"
              ? "Use o e-mail e a senha da sua conta ACADEMIA 9."
              : "Plataforma pessoal: crie a conta do dono para começar."}
          </p>

          {/* Alternador Entrar / Criar conta */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-line bg-bg-elev p-1">
            {(["entrar", "criar"] as const).map((modo) => (
              <button
                key={modo}
                type="button"
                onClick={() => trocarModo(modo)}
                aria-pressed={modoForm === modo}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  modoForm === modo
                    ? "bg-primary/15 text-primary-lume"
                    : "text-fg-muted hover:text-fg",
                )}
              >
                {modo === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <form onSubmit={aoEnviar} className="mt-5 space-y-4" noValidate>
            <Input
              label="E-mail"
              type="email"
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              error={erros.email}
              autoComplete="email"
              placeholder="voce@exemplo.com"
            />
            <Input
              label="Senha"
              type="password"
              value={senha}
              onChange={(evento) => setSenha(evento.target.value)}
              error={erros.senha}
              autoComplete={modoForm === "criar" ? "new-password" : "current-password"}
              hint={modoForm === "criar" ? `Mínimo de ${SENHA_MINIMA} caracteres.` : null}
            />
            {modoForm === "criar" && (
              <Input
                label="Confirmar senha"
                type="password"
                value={confirmar}
                onChange={(evento) => setConfirmar(evento.target.value)}
                error={erros.confirmar}
                autoComplete="new-password"
              />
            )}

            {erroServidor && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400"
              >
                {erroServidor}
              </p>
            )}
            {aviso && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400"
              >
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {aviso}
              </p>
            )}

            <Button type="submit" className="w-full" loading={enviando}>
              {modoForm === "entrar" ? (
                <>
                  <LogIn className="size-4" aria-hidden="true" /> Entrar
                </>
              ) : (
                <>
                  <UserPlus className="size-4" aria-hidden="true" /> Criar conta
                </>
              )}
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-xs text-fg-muted">
          ACADEMIA 9 · plataforma pessoal · acesso único do dono
        </p>
      </div>
    </div>
  );
}
