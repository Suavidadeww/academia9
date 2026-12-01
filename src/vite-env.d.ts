/// <reference types="vite/client" />

// Variáveis públicas do frontend (prefixo VITE_).
// Segredos NUNCA entram aqui: ficam apenas nas Cloudflare Pages Functions
// (variáveis tipo Secret na Cloudflare, sem prefixo VITE_).
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
