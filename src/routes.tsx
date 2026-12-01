import { Navigate, Route, Routes } from "react-router";
import { NAV_ITEMS } from "@/config/navigation";
import { AppLayout } from "@/layouts/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PagePlaceholderPage } from "@/pages/PagePlaceholderPage";

/**
 * Mapa de rotas derivado do registro central de navegação
 * (src/config/navigation.ts). Páginas ainda não implementadas usam o
 * placeholder honesto com a parte do plano em que serão construídas.
 */
export function AppRoutes() {
  return (
    <Routes>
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
    </Routes>
  );
}
