import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { env } from "@/config/env";
import { getSupabaseClient } from "@/services/supabase/client";

/**
 * Estado global de autenticação (Parte 3): expõe o usuário da sessão do
 * Supabase Auth e as operações entrar/cadastrar/sair. Nenhum segredo passa
 * por aqui — o contexto carrega apenas o que a anon key + RLS autorizam.
 */

export type SessaoStatus =
  | "verificando"
  | "nao_configurado"
  | "autenticado"
  | "visitante";

export type ResultadoCadastro = "autenticado" | "confirmar_email";

export interface SessaoContexto {
  usuario: User | null;
  status: SessaoStatus;
  entrar(email: string, senha: string): Promise<void>;
  cadastrar(email: string, senha: string): Promise<ResultadoCadastro>;
  sair(): Promise<void>;
}

const SessaoContext = createContext<SessaoContexto | null>(null);

/** Traduz as mensagens de erro mais comuns do Supabase Auth para PT-BR. */
function mensagemDeErro(origem: string): string {
  const m = origem.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed"))
    return "Confirme seu e-mail antes de entrar (verifique a caixa de entrada).";
  if (m.includes("user already registered"))
    return "Já existe uma conta com este e-mail — use Entrar.";
  if (m.includes("password should be at least") || m.includes("password is too weak"))
    return "Senha muito curta ou fraca para os requisitos do Supabase.";
  if (m.includes("rate limit") || m.includes("too many requests"))
    return "Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.";
  if (m.includes("invalid email") || m.includes("unable to validate email"))
    return "E-mail inválido.";
  if (m.includes("signups not allowed"))
    return "Novos cadastros estão desativados neste projeto.";
  return "Não foi possível concluir a operação. Tente novamente em instantes.";
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [carregando, setCarregando] = useState(true);
  const configurado = env.isSupabaseConfigured;

  useEffect(() => {
    if (!configurado) {
      setCarregando(false);
      return;
    }
    let ativo = true;
    const client = getSupabaseClient();

    // Sessão atual (persistida no localStorage pelo cliente da Parte 1)...
    client.auth
      .getSession()
      .then(({ data }) => {
        if (ativo) {
          setUsuario(data.session?.user ?? null);
          setCarregando(false);
        }
      })
      .catch(() => {
        if (ativo) setCarregando(false);
      });

    // ...e mudanças em tempo real (login, logout, expiração, confirmação).
    const { data: inscricao } = client.auth.onAuthStateChange((_evento, sessao) => {
      setUsuario(sessao?.user ?? null);
      setCarregando(false);
    });

    return () => {
      ativo = false;
      inscricao.subscription.unsubscribe();
    };
  }, [configurado]);

  const entrar = useCallback(async (email: string, senha: string) => {
    const { error } = await getSupabaseClient().auth.signInWithPassword({
      email,
      password: senha,
    });
    if (error) throw new Error(mensagemDeErro(error.message));
  }, []);

  const cadastrar = useCallback(
    async (email: string, senha: string): Promise<ResultadoCadastro> => {
      const { data, error } = await getSupabaseClient().auth.signUp({
        email,
        password: senha,
      });
      if (error) throw new Error(mensagemDeErro(error.message));
      // Com confirmação de e-mail desativada, o Supabase já devolve a sessão.
      return data.session ? "autenticado" : "confirmar_email";
    },
    [],
  );

  const sair = useCallback(async () => {
    // O listener onAuthStateChange zera o usuário; RequireAuth expulsa da área privada.
    await getSupabaseClient().auth.signOut();
  }, []);

  const valor = useMemo<SessaoContexto>(() => {
    const status: SessaoStatus = !configurado
      ? "nao_configurado"
      : carregando
        ? "verificando"
        : usuario
          ? "autenticado"
          : "visitante";
    return { usuario, status, entrar, cadastrar, sair };
  }, [configurado, carregando, usuario, entrar, cadastrar, sair]);

  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

/** Hook dedicado do contexto de sessão (convenção da pasta contexts/). */
export function useSessao(): SessaoContexto {
  const contexto = useContext(SessaoContext);
  if (!contexto) {
    throw new Error("useSessao deve ser usado dentro de <SessaoProvider>.");
  }
  return contexto;
}
