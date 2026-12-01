import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/config/env";

/**
 * Fábrica do cliente Supabase (singleton).
 *
 * Usa APENAS a anon key pública: a segurança dos dados depende das políticas
 * RLS no banco (implementadas na Parte 2, em supabase/migrations/). A
 * service_role key NUNCA entra no navegador — se algum dia for necessária,
 * será somente dentro de uma Cloudflare Pages Function, como segredo do
 * servidor.
 */

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return env.isSupabaseConfigured;
}

export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const { url, anonKey } = env.supabase;
  if (!url || !anonKey) {
    throw new Error(
      "Supabase não configurado: preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env (veja .env.example).",
    );
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "academia9:auth",
    },
  });

  return cachedClient;
}
