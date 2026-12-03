import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";

/**
 * Estado honesto para "Supabase não configurado": sem as variáveis VITE_ no
 * ambiente, a autenticação e a área privada não funcionam — e o motivo, com
 * a correção, fica explicado na tela (Parte 3). Usado em RequireAuth
 * (routes.tsx) e na LoginPage.
 */
export function SupabaseNaoConfigurado() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <Card className="w-full max-w-lg p-6 text-center">
        <AlertTriangle className="mx-auto size-8 text-primary" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-semibold text-fg">Supabase não configurado</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          Defina{" "}
          <code className="text-primary-lume">VITE_SUPABASE_URL</code> e{" "}
          <code className="text-primary-lume">VITE_SUPABASE_ANON_KEY</code> no ambiente do
          Cloudflare Pages (ou no arquivo .env local) e gere um novo deploy. Instruções em
          docs/DEPLOY.md.
        </p>
      </Card>
    </div>
  );
}
