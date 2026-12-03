import { Link } from "react-router";
import { ArrowLeft, Hourglass } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/button-styles";
import { APP_TOTAL_PARTS } from "@/config/app";
import type { NavItem } from "@/config/navigation";
import { usePageTitle } from "@/hooks/usePageTitle";

/**
 * Placeholder honesto: cada página futura tem rota real e uma explicação
 * clara de quando será implementada — sem dados simulados nem botões falsos.
 */
export function PagePlaceholderPage({ item }: { item: NavItem }) {
  usePageTitle(item.label);

  return (
    <div className="animate-rise space-y-6">
      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-line-primary bg-primary/10 text-primary-lume shadow-glow-sm">
          <item.icon className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-fg sm:text-2xl">{item.label}</h1>
          <p className="mt-1 text-sm text-fg-muted">{item.description}</p>
        </div>
      </header>

      <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <Hourglass className="size-6 text-primary" aria-hidden="true" />
        <Badge variant="primary">
          Prevista para a Parte {item.availableFrom} de {APP_TOTAL_PARTS}
        </Badge>
        <p className="max-w-lg text-sm leading-relaxed text-fg-muted">
          As Partes concluídas entregaram a fundação, o banco de dados com RLS, a
          autenticação, o acervo de cursos com importação de materiais e o leitor
          com anotações. Esta seção será implementada de fato na parte indicada
          do plano — sem dados simulados. O detalhamento está em{" "}
          <code className="rounded bg-bg-elev px-1 py-0.5 text-xs">docs/ROADMAP.md</code>.
        </p>
        <Link to="/dashboard" className={buttonClasses("secondary", "md")}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar ao dashboard
        </Link>
      </Card>
    </div>
  );
}
