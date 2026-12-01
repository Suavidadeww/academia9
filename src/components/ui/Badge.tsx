import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export type BadgeVariant = "primary" | "neutral" | "success";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  primary: "border-primary/40 bg-primary/10 text-primary-lume",
  neutral: "border-line bg-white/5 text-fg-muted",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "neutral", className, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    />
  );
}
