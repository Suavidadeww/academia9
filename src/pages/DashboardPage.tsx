import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import type { LucideIcon } from "lucide-react";
import {
  BookOpenCheck,
  ClipboardCheck,
  Database,
  GraduationCap,
  Layers,
  ListChecks,
  MonitorSmartphone,
  Palette,
  Route,
  ServerCog,
  Target,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/button-styles";
import { Spinner } from "@/components/ui/Spinner";
import { APP_NAME, APP_TOTAL_PARTS } from "@/config/app";
import { env } from "@/config/env";
import { CONCLUDED_PARTS, ROADMAP } from "@/config/roadmap";
import { useApiHealth } from "@/hooks/useApiHealth";
import { usePageTitle } from "@/hooks/usePageTitle";
import { achatarTrilhas, carregarTrilha } from "@/services/supabase/cursos";
import { listarExercicios, resumoPorExercicio } from "@/services/supabase/exercicios";
import { listarProgresso } from "@/services/supabase/progresso";
import { CATEGORY_LABELS } from "@/types/domain";
import { cn } from "@/utils/cn";

const CATEGORIES = Object.entries(CATEGORY_LABELS);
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

/** Métricas reais do banco para a seção de progresso (Parte 6). */
interface MetricasReais {
  cursos: number;
  aulas: number;
  concluidas: number;
  exercicios: number;
  tentativas: number;
  acertos: number;
  porCurso: { titulo: string; total: number; concluidas: number }[];
}

function Metrica({
  icon: Icon,
  valor,
  rotulo,
}: {
  icon: LucideIcon;
  valor: string;
  rotulo: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-bg-elev/60 p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-lg font-bold leading-tight text-fg">{valor}</p>
        <p className="truncate text-xs text-fg-muted">{rotulo}</p>
      </div>
    </div>
  );
}

/** Seção de progresso real (Parte 6): dados do banco, sem mock. */
function ProgressoReal() {
  const [metricas, setMetricas] = useState<MetricasReais | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const trilhas = await carregarTrilha();
      const [progresso, exercicios, resumo] = await Promise.all([
        listarProgresso(),
        listarExercicios(),
        resumoPorExercicio(),
      ]);

      const concluidasSet = new Set(progresso.map((item) => item.lessonId));
      const porCurso = trilhas.map((trilha) => {
        const aulas = trilha.modulos.flatMap((modulo) => modulo.aulas);
        return {
          titulo: trilha.curso.title,
          total: aulas.length,
          concluidas: aulas.filter((aula) => concluidasSet.has(aula.id)).length,
        };
      });

      let tentativas = 0;
      let acertos = 0;
      for (const item of resumo.values()) {
        tentativas += item.tentativas;
        acertos += item.acertos;
      }

      setMetricas({
        cursos: trilhas.length,
        aulas: achatarTrilhas(trilhas).length,
        concluidas: progresso.length,
        exercicios: exercicios.length,
        tentativas,
        acertos,
        porCurso: porCurso.filter((curso) => curso.total > 0),
      });
    } catch (falha) {
      setErro(
        falha instanceof Error
          ? falha.message
          : "Falha ao carregar o progresso do banco.",
      );
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (erro) {
    return (
      <Card className="border-red-500/40 p-5">
        <p className="text-sm text-red-400">{erro}</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => void carregar()}>
          Tentar novamente
        </Button>
      </Card>
    );
  }

  if (!metricas) {
    return (
      <div className="flex items-center justify-center gap-3 py-10 text-sm text-fg-muted">
        <Spinner />
        Carregando seu progresso...
      </div>
    );
  }

  const aproveitamento =
    metricas.tentativas > 0
      ? Math.round((metricas.acertos / metricas.tentativas) * 100)
      : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Metrica icon={Layers} valor={String(metricas.cursos)} rotulo="Cursos no acervo" />
        <Metrica icon={ListChecks} valor={String(metricas.aulas)} rotulo="Aulas disponíveis" />
        <Metrica icon={BookOpenCheck} valor={String(metricas.concluidas)} rotulo="Aulas concluídas" />
        <Metrica icon={ClipboardCheck} valor={String(metricas.exercicios)} rotulo="Exercícios criados" />
        <Metrica icon={Target} valor={String(metricas.tentativas)} rotulo="Tentativas respondidas" />
        <Metrica
          icon={GraduationCap}
          valor={aproveitamento === null ? "—" : `${aproveitamento}%`}
          rotulo="Aproveitamento geral"
        />
      </div>

      {metricas.porCurso.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-fg">Progresso por curso</h3>
          <ul className="mt-4 space-y-4">
            {metricas.porCurso.map((curso) => {
              const percentual = Math.round((curso.concluidas / curso.total) * 100);
              return (
                <li key={curso.titulo}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-fg">{curso.titulo}</span>
                    <span className="shrink-0 text-fg-muted">
                      {curso.concluidas}/{curso.total} ({percentual}%)
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                    role="progressbar"
                    aria-valuenow={percentual}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso do curso ${curso.titulo}`}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        percentual === 100 ? "bg-emerald-400" : "bg-primary",
                      )}
                      style={{ width: `${percentual}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {metricas.cursos === 0 && (
        <p className="text-sm text-fg-muted">
          Crie seu primeiro curso em <Link to="/cursos" className="text-primary-lume hover:text-primary">Meus cursos</Link> — o
          progresso aparece aqui automaticamente a partir das aulas concluídas no Leitor.
        </p>
      )}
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
          <Link to="/cursos" className={buttonClasses("primary", "md")}>
            Meus cursos
          </Link>
          <Link to="/leitor" className={buttonClasses("secondary", "md")}>
            Leitor de aulas
          </Link>
          <Link to="/exercicios" className={buttonClasses("ghost", "md")}>
            Exercícios
          </Link>
        </div>
      </section>

      {/* Progresso real (Parte 6): dados direto do banco, sob RLS */}
      <section className="animate-rise space-y-4">
        <h2 className="text-base font-semibold text-fg">Seu progresso</h2>
        <ProgressoReal />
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
            detail="Cloudflare Pages Functions · /api/health e rotas de IA (/api/ia/*)."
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
                ? "Credenciais ativas — schema versionado em supabase/migrations com RLS em todas as tabelas (0001–0009)."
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
            Cadastradas no banco pela migration de seed da Parte 2 (tabela
            categories com RLS) e associáveis aos cursos desde a Parte 4, na
            criação e na edição.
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
