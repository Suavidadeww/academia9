import { Link, NavLink, Outlet } from "react-router";
import { LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME, APP_TOTAL_PARTS, APP_VERSION } from "@/config/app";
import { NAV_ITEMS, PAGINAS_IMPLEMENTADAS } from "@/config/navigation";
import { CONCLUDED_PARTS } from "@/config/roadmap";
import { useSessao } from "@/contexts/SessaoContext";
import { useSidebar } from "@/hooks/useSidebar";
import { cn } from "@/utils/cn";

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto px-3 pb-4">
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => (
          <li key={item.id}>
            <NavLink
              to={item.path}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary-lume"
                    : "text-fg-muted hover:bg-white/5 hover:text-fg",
                )
              }
            >
              <item.icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              {item.availableFrom > 1 && !PAGINAS_IMPLEMENTADAS.has(item.id) && (
                <span className="rounded border border-line px-1.5 py-0.5 text-[10px] text-fg-muted">
                  P{item.availableFrom}
                </span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SidebarFooter() {
  const { usuario, sair } = useSessao();

  return (
    <footer className="border-t border-line px-4 py-3 text-xs text-fg-muted">
      {usuario?.email && (
        <div className="mb-3 flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line-primary bg-primary/10 text-sm font-bold uppercase text-primary-lume"
          >
            {usuario.email.charAt(0)}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-xs font-medium text-fg"
              title={usuario.email}
            >
              {usuario.email}
            </span>
            <span className="block text-[10px]">Sessão ativa</span>
          </span>
          <button
            type="button"
            onClick={() => void sair()}
            aria-label="Encerrar sessão"
            title="Sair"
            className="rounded-lg border border-line p-1.5 transition-colors hover:border-line-primary hover:text-fg"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      {APP_NAME} · v{APP_VERSION} · {CONCLUDED_PARTS} de {APP_TOTAL_PARTS} partes concluídas
    </footer>
  );
}

/**
 * Shell do aplicativo: sidebar fixa no desktop e drawer com overlay no
 * mobile-first (Android/iPhone/tablet). O conteúdo ocupa o restante da tela.
 */
export function AppLayout() {
  const { isOpen, open, close } = useSidebar();

  return (
    <div className="min-h-dvh bg-bg">
      {/* Acessibilidade: pular direto para o conteúdo */}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Pular para o conteúdo
      </a>

      {/* Sidebar fixa — desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-line bg-bg-elev lg:flex">
        <Link
          to="/dashboard"
          className="flex items-center px-4 py-5"
          aria-label={`${APP_NAME} — início`}
        >
          <Logo />
        </Link>
        <NavList />
        <SidebarFooter />
      </aside>

      {/* Drawer com overlay — telas pequenas */}
      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={close} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col border-r border-line bg-bg-elev"
          >
            <div className="flex items-center justify-between px-4 py-4">
              <Logo />
              <button
                type="button"
                onClick={close}
                autoFocus
                aria-label="Fechar menu"
                className="rounded-lg border border-line p-2 text-fg-muted transition-colors hover:text-fg"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <NavList onNavigate={close} />
            <SidebarFooter />
          </div>
        </div>
      )}

      {/* Barra superior — telas pequenas */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/dashboard" aria-label={`${APP_NAME} — início`}>
          <Logo />
        </Link>
        <button
          type="button"
          onClick={open}
          aria-label="Abrir menu"
          aria-expanded={isOpen}
          className="rounded-lg border border-line p-2 text-fg-muted transition-colors hover:text-fg"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </header>

      <main id="conteudo" className="lg:pl-72">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
