import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

/** Estado vazio reutilizável (usado a partir das próximas partes). */
export function EmptyState({ icon: Icon, title, description, children, className }: EmptyStateProps) {
  return (
    <section
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-bg-elev/50 px-6 py-12 text-center",
        className,
      )}
    >
      {Icon && (
        <div className="flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </div>
      )}
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      {description && <p className="max-w-md text-sm text-fg-muted">{description}</p>}
      {children}
    </section>
  );
}
