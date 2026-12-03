/**
 * Autenticação e utilidades comuns das rotas /api/ia (Parte 7).
 *
 * O navegador nunca é fonte de verdade: cada rota exige o token de sessão
 * do Supabase no cabeçalho Authorization (Bearer) e o valida contra o
 * endpoint /auth/v1/user do próprio projeto — usando a URL e a anon key
 * (públicas por design, mas necessárias no runtime das Functions). Só depois
 * de autenticado o servidor toca no banco (via PostgREST, sob RLS do próprio
 * usuário) ou decifra chaves.
 */

export interface EnvironmentIa {
  /** URL do projeto Supabase (ex.: https://xyz.supabase.co). */
  SUPABASE_URL?: string;
  /** Anon key do projeto (pública por design; proteção real é a RLS). */
  SUPABASE_ANON_KEY?: string;
  /** Segredo usado para cifrar/decifrar as chaves de IA (AES-GCM). */
  MASTER_KEY?: string;
}

export interface UsuarioVerificado {
  id: string;
  email: string;
}

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

export function respostaJson(dados: unknown, status = 200): Response {
  return new Response(JSON.stringify(dados), { status, headers: JSON_HEADERS });
}

export function respostaErro(
  status: number,
  mensagem: string,
  detalhes?: Record<string, string>,
): Response {
  return respostaJson({ erro: mensagem, ...detalhes }, status);
}

/** Lê e valida o corpo JSON, com limite de tamanho defensivo. */
export async function corpoJson(
  request: Request,
  limiteBytes = 512 * 1024,
): Promise<Record<string, unknown>> {
  const bruto = await request.text();
  if (bruto.length > limiteBytes) {
    throw new Error("payload_grande");
  }
  try {
    const dados = JSON.parse(bruto) as unknown;
    if (typeof dados !== "object" || dados === null || Array.isArray(dados)) {
      throw new Error();
    }
    return dados as Record<string, unknown>;
  } catch {
    throw new Error("json_invalido");
  }
}

/**
 * Verifica o token de sessão do Supabase e devolve o usuário. Nenhuma
 * informação do token é logada; falha vira 401 genérico.
 */
export async function verificarUsuario(
  request: Request,
  env: EnvironmentIa,
): Promise<UsuarioVerificado | null> {
  const url = env.SUPABASE_URL?.trim();
  const anonKey = env.SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;

  const authorization = request.headers.get("Authorization") ?? "";
  const [esquema, token] = authorization.split(" ");
  if (esquema?.toLowerCase() !== "bearer" || !token) return null;

  try {
    const resposta = await fetch(`${url}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: anonKey,
      },
    });
    if (!resposta.ok) return null;
    const usuario = (await resposta.json()) as {
      id?: string;
      email?: string;
    };
    if (!usuario.id) return null;
    return { id: usuario.id, email: usuario.email ?? "" };
  } catch {
    return null;
  }
}

/**
 * Rate limiting básico em memória por usuário (critério da Parte 7).
 * Voluntário: vale por instância do worker; a plataforma é single user,
 * então o objetivo é frear loops/abuso imediato, não multi-tenant.
 */
const JANELA_MS = 60_000;
const LIMITE_POR_JANELA = 12;
const chamadas = new Map<string, { contador: number; expira: number }>();

export function excedeuRateLimit(userId: string): boolean {
  const agora = Date.now();
  const registro = chamadas.get(userId);
  if (!registro || registro.expira <= agora) {
    chamadas.set(userId, { contador: 1, expira: agora + JANELA_MS });
    return false;
  }
  registro.contador += 1;
  return registro.contador > LIMITE_POR_JANELA;
}
