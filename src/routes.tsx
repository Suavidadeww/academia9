import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { SupabaseNaoConfigurado } from "@/components/SupabaseNaoConfigurado";
import { Spinner } from "@/components/ui/Spinner";
import { NAV_ITEMS } from "@/config/navigation";
import { useSessao } from "@/contexts/SessaoContext";
import { AppLayout } from "@/layouts/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PagePlaceholderPage } from "@/pages/PagePlaceholderPage";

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
 * Mapa de rotas derivado do registro central de navegação
 * (src/config/navigation.ts). Páginas ainda não implementadas usam o
 * placeholder honesto com a parte do plano em que serão construídas.
 * A partir da Parte 3, todo o conteúdo fica atrás de <RequireAuth />.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          {NAV_ITEMS.filter((item) => item.id !== "dashboard").map((item) => (
            <Route
              key={item.id}
              path={item.path}
              element={<PagePlaceholderPage item={item} />}
            />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
