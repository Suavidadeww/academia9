export type ClassValue = string | false | null | undefined;

/** Junta condicionalmente nomes de classes CSS. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
