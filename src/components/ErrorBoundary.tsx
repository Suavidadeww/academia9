import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Barreira de erro global: impede que uma exceção de renderização deixe a
 * tela em branco, sem engolir o problema (o erro é sempre registrado).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[ACADEMIA 9] Erro não tratado na interface:", error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-bg p-6">
          <Card className="w-full max-w-md p-6 text-center">
            <h1 className="text-lg font-semibold text-fg">Algo deu errado</h1>
            <p className="mt-2 text-sm text-fg-muted">
              Ocorreu um erro inesperado na interface. Recarregue a página para
              recuperar o aplicativo.
            </p>
            <div className="mt-5 flex justify-center">
              <Button onClick={() => window.location.reload()}>Recarregar página</Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
