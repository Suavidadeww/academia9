import { Link } from "react-router";
import type { LucideIcon } from "lucide-react";
import {
  Database,
  Layers,
  MonitorSmartphone,
  Palette,
  Route,
  ServerCog,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/button-styles";
import { Spinner } from "@/components/ui/Spinner";
import { APP_NAME, APP_TOTAL_PARTS } from "@/config/app";
import { env } from "@/config/env";
import { ROADMAP } from "@/config/roadmap";
import { useApiHealth } from "@/hooks/useApiHealth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { CATEGORY_LABELS } from "@/types/domain";
import { cn } from "@/utils/cn";

const CATEGORIES = Object.entries(CATEGORY_LABELS);
const CONCLUDED_PARTS = ROADMAP.filter((part) => part.status === "concluida").length;
const HERO_BADGE =
  CONCLUDED_PARTS === 1
    ? `Parte 1 de ${APP_TOTAL_PARTS} concluída`
    : `Partes 1–${CONCLUDED_PARTS} de ${APP_TOTAL_PARTS} concluídas`;

function StatusRow({
  icon: Icon,
  label,
  detail,
  badge,
}: {
  icon: LucideIcon;
  label: string;
  detail: string;
  badge: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-bg-elev/60 p-4">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-fg">{label}</h3>
          {badge}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-fg-muted">{detail}</p>
      </div>
    </div>
  );
}

export function DashboardPage() {
  usePageTitle("Dashboard");
  const apiStatus = useApiHealth();

  return (
    <div className="space-y-8">
      {/* Apresentação */}
      <section className="animate-rise">
        <Badge variant="primary">{HERO_BADGE}</Badge>
        <h1 className="mt-4 text-2xl font-bold text-fg sm:text-3xl">
          Bem-vindo à {APP_NAME}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-fg-muted sm:text-base">
          Sua plataforma pessoal de formação profissional: cursos gerados por IA,
          estudo exclusivamente por texto, anotações, exercícios e preparação para
          funções de gerência, supervisão, coordenação e liderança de equipe.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href="#fundacao" className={buttonClasses("primary", "md")}>
            Status da fundação
          </a>
          <Link to="/cursos" className={buttonClasses("secondary", "md")}>
            Meus cursos
          </Link>
          <Link to="/gerar-curso" className={buttonClasses("ghost", "md")}>
            Gerar curso com IA
          </Link>
        </div>
      </section>

      {/* Status real da fundação (Parte 1) */}
      <section id="fundacao" className="scroll-mt-24 space-y-4">
        <h2 className="text-base font-semibold text-fg">Status da fundação</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatusRow
            icon={Layers}
            label="Frontend"
            detail="React + Vite + TypeScript em modo estrito."
            badge={<Badge variant="success">Ativo</Badge>}
          />
          <StatusRow
            icon={Palette}
            label="Identidade visual"
            detail="Tailwind CSS v4 com os tokens da paleta ACADEMIA 9."
            badge={<Badge variant="success">Ativo</Badge>}
          />
          <StatusRow
            icon={Route}
            label="Rotas"
            detail="React Router v7 com as 14 páginas previstas mapeadas."
            badge={<Badge variant="success">Ativo</Badge>}
          />
          <StatusRow
            icon={ServerCog}
            label="Backend"
            detail="Cloudflare Pages Functions · endpoint /api/health."
            badge={
              apiStatus === "checking" ? (
                <Spinner className="size-4" />
              ) : apiStatus === "online" ? (
                <Badge variant="success">Online</Badge>
              ) : (
                <Badge>Indisponível em dev</Badge>
              )
            }
          />
          <StatusRow
            icon={Database}
            label="Banco de dados"
            detail={
              env.isSupabaseConfigured
                ? "Credenciais ativas — schema da Parte 2 versionado em supabase/migrations com RLS em todas as tabelas."
                : "Aguardando credenciais — preencha .env a partir de .env.example e aplique as migrations de supabase/migrations."
            }
            badge={
              env.isSupabaseConfigured ? (
                <Badge variant="success">Configurado</Badge>
              ) : (
                <Badge>Pendente</Badge>
              )
            }
          />
          <StatusRow
            icon={MonitorSmartphone}
            label="PWA"
            detail="Manifest, ícones e cores do tema já definidos para instalação."
            badge={<Badge variant="success">Preparado</Badge>}
          />
        </div>
        <p className="text-xs text-fg-muted">
          Em desenvolvimento local o endpoint /api/health não é servido pelo Vite;
          ele responde após o deploy na Cloudflare ou com{" "}
          <code className="rounded bg-bg-elev px-1 py-0.5">npx wrangler pages dev dist</code>.
        </p>
      </section>

      {/* Plano de 12 partes */}
      <section className="animate-rise space-y-4">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
            <h2 className="text-base font-semibold text-fg">Plano de desenvolvimento</h2>
            <Badge variant="primary">
              {CONCLUDED_PARTS} de {APP_TOTAL_PARTS} concluída
              {CONCLUDED_PARTS > 1 ? "s" : ""}
            </Badge>
          </div>
          <ol className="divide-y divide-line border-t border-line">
            {ROADMAP.map((part) => (
              <li key={part.numero} className="flex gap-4 px-5 py-4">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold",
                    part.status === "concluida"
                      ? "border-primary/40 bg-primary/10 text-primary-lume"
                      : "border-line bg-bg-elev text-fg-muted",
                  )}
                >
                  {part.numero}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-medium text-fg">{part.titulo}</h3>
                    {part.status === "concluida" ? (
                      <Badge variant="success">Concluída</Badge>
                    ) : (
                      <Badge>Planejada</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-fg-muted">{part.resumo}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      {/* Categorias profissionais previstas */}
      <section className="space-y-4">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-fg">
            Categorias profissionais previstas
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            Cadastradas no banco pela migration de seed da Parte 2
            (tabela categories com RLS); a associação a cursos entra na Parte 4.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {CATEGORIES.map(([slug, label]) => (
              <li key={slug}>
                <Badge>{label}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
