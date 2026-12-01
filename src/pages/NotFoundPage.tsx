import { Link } from "react-router";
import { Compass } from "lucide-react";
import { buttonClasses } from "@/components/ui/button-styles";
import { usePageTitle } from "@/hooks/usePageTitle";

export function NotFoundPage() {
  usePageTitle("Página não encontrada");

  return (
    <div className="animate-rise flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <Compass className="size-10 text-primary" aria-hidden="true" />
      <h1 className="text-xl font-bold text-fg sm:text-2xl">Página não encontrada</h1>
      <p className="max-w-md text-sm text-fg-muted">
        O endereço acessado não corresponde a nenhuma página da plataforma.
      </p>
      <Link to="/dashboard" className={buttonClasses("secondary", "md")}>
        Voltar ao dashboard
      </Link>
    </div>
  );
}
