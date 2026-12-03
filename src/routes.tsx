import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import type { ComponentType } from "react";
import { SupabaseNaoConfigurado } from "@/components/SupabaseNaoConfigurado";
import { Spinner } from "@/components/ui/Spinner";
import { NAV_ITEMS } from "@/config/navigation";
import { useSessao } from "@/contexts/SessaoContext";
import { AppLayout } from "@/layouts/AppLayout";
import { AnotacoesPage } from "@/pages/AnotacoesPage";
import { BibliotecaPage } from "@/pages/BibliotecaPage";
import { CursoDetalhePage } from "@/pages/CursoDetalhePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ExerciciosPage } from "@/pages/ExerciciosPage";
import { ImportarPage } from "@/pages/ImportarPage";
import { LeitorPage } from "@/pages/LeitorPage";
import { LoginPage } from "@/pages/LoginPage";
import { MeusCursosPage } from "@/pages/MeusCursosPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PagePlaceholderPage } from "@/pages/PagePlaceholderPage";
import { ProfessorPage } from "@/pages/ProfessorPage";

/**
 * Guarda de rotas da Parte 3: bloqueia toda a área privada até existir
 * sessão válida no Supabase Auth. Visitante vai para /login com memória do
 * destino pretendido; sem credenciais no ambiente, mostra o estado honesto.
 */
function RequireAuth() {
  const { status } = useSessao();
  const location = useLocation();

  if (status === "verificando") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-8" label="Verificando sessão" />
      </div>
    );
  }
  if (status === "nao_configurado") {
    return <SupabaseNaoConfigurado />;
  }
  if (status === "visitante") {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />;
  }
  return <Outlet />;
}

/**
 * Páginas já implementadas, por id de navegação (src/config/navigation.ts).
 * Itens sem página implementada continuam no placeholder honesto com a
 * parte do plano em que serão construídos.
 */
const PAGINAS: Record<string, ComponentType> = {
  cursos: MeusCursosPage,
  biblioteca: BibliotecaPage,
  importar: ImportarPage,
  leitor: LeitorPage,
  anotacoes: AnotacoesPage,
  exercicios: ExerciciosPage,
  professor: ProfessorPage,
};

/**
 * Mapa de rotas derivado do registro central de navegação
 * (src/config/navigation.ts). A partir da Parte 3, todo o conteúdo fica
 * atrás de <RequireAuth />.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          {/* Detalhe do curso: rota com parâmetro (Parte 4). */}
          <Route path="/cursos/:cursoId" element={<CursoDetalhePage />} />
          {NAV_ITEMS.filter((item) => item.id !== "dashboard").map((item) => {
            const Pagina = PAGINAS[item.id];
            return Pagina ? (
              <Route key={item.id} path={item.path} element={<Pagina />} />
            ) : (
              <Route
                key={item.id}
                path={item.path}
                element={<PagePlaceholderPage item={item} />}
              />
            );
          })}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
