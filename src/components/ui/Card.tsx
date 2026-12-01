import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

/** Card padrão da plataforma: superfície #19151F com borda fina. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-line bg-surface", className)} {...rest} />;
}
