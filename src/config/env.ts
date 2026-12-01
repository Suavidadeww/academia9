/**
 * Configuração pública do aplicativo, lida das variáveis VITE_.
 * Aqui só entram valores seguros para o navegador (anon key do Supabase,
 * protegida pelas políticas RLS). Segredos ficam exclusivamente nas
 * Cloudflare Pages Functions.
 */

export interface AppEnv {
  mode: string;
  isProd: boolean;
  supabase: {
    url: string | null;
    anonKey: string | null;
  };
  isSupabaseConfigured: boolean;
}

function readPublicEnv(): AppEnv {
  const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
  const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

  let url: string | null = rawUrl.length > 0 ? rawUrl : null;
  if (url !== null) {
    try {
      new URL(url);
    } catch {
      console.warn("[ACADEMIA 9] VITE_SUPABASE_URL inválida — valor ignorado.");
      url = null;
    }
  }

  const anonKey = rawAnonKey.length > 0 ? rawAnonKey : null;
  const isSupabaseConfigured = url !== null && anonKey !== null;

  if (!isSupabaseConfigured && import.meta.env.DEV) {
    console.info(
      "[ACADEMIA 9] Supabase ainda não configurado. Copie .env.example para .env e preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.",
    );
  }

  return {
    mode: import.meta.env.MODE,
    isProd: import.meta.env.PROD,
    supabase: { url, anonKey },
    isSupabaseConfigured,
  };
}

export const env = readPublicEnv();
