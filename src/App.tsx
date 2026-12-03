import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SessaoProvider } from "@/contexts/SessaoContext";
import { AppRoutes } from "@/routes";

export default function App() {
  return (
    <ErrorBoundary>
      <SessaoProvider>
        <AppRoutes />
      </SessaoProvider>
    </ErrorBoundary>
  );
}
