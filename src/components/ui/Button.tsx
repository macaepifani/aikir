import type { ButtonHTMLAttributes } from "react";
import Link from "next/link";

type Variante = "primario" | "secundario" | "fantasma" | "claro";

const estilos: Record<Variante, string> = {
  primario: "bg-chocolate text-crema hover:bg-negro",
  secundario: "border border-chocolate text-chocolate hover:bg-chocolate hover:text-crema",
  fantasma: "text-chocolate hover:bg-beige/60",
  claro: "bg-crema text-negro hover:bg-beige",
};

const base =
  "etiqueta inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50";

interface Comun {
  variante?: Variante;
  className?: string;
}

export function Button({
  variante = "primario",
  className = "",
  ...props
}: Comun & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`${base} ${estilos[variante]} ${className}`} {...props} />;
}

export function ButtonLink({
  variante = "primario",
  className = "",
  href,
  children,
}: Comun & { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`${base} ${estilos[variante]} ${className}`}>
      {children}
    </Link>
  );
}
