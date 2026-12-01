import { APP_NAME } from "@/config/app";
import { cn } from "@/utils/cn";

export interface LogoProps {
  /** Mostra apenas o símbolo, sem o nome. */
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-xl border border-line-primary bg-primary/10 text-lg font-bold text-primary-lume shadow-glow-sm"
      >
        9
      </span>
      {!compact && (
        <span className="text-sm font-semibold tracking-[0.18em] text-fg">
          {APP_NAME}
        </span>
      )}
    </span>
  );
}
