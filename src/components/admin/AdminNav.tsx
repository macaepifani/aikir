"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ENLACES = [
  { href: "/admin", etiqueta: "Inicio", exacto: true },
  { href: "/admin/productos", etiqueta: "Productos" },
  { href: "/admin/stock", etiqueta: "Stock" },
  { href: "/admin/categorias", etiqueta: "Categorías" },
];

export function AdminNav({ email }: { email: string }) {
  const ruta = usePathname();
  const activo = (e: (typeof ENLACES)[number]) =>
    e.exacto ? ruta === e.href : ruta.startsWith(e.href);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-beige bg-crema">
        <div className="contenedor flex h-14 items-center justify-between gap-6">
          <Link href="/admin" className="font-display text-2xl">
            AIKIR <span className="etiqueta text-taupe">admin</span>
          </Link>
          <nav aria-label="Administración" className="hidden gap-8 md:flex">
            {ENLACES.map((e) => (
              <Link
                key={e.href}
                href={e.href}
                aria-current={activo(e) ? "page" : undefined}
                className={`etiqueta py-2 ${activo(e) ? "border-b border-chocolate" : "text-taupe"}`}
              >
                {e.etiqueta}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-taupe md:inline">{email}</span>
            <Link href="/" className="etiqueta text-taupe underline">
              Ver tienda
            </Link>
          </div>
        </div>
      </header>

      {/* Navegación inferior: al alcance del pulgar */}
      <nav
        aria-label="Administración"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-beige bg-crema pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {ENLACES.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            aria-current={activo(e) ? "page" : undefined}
            className={`etiqueta flex min-h-14 items-center justify-center px-1 text-center text-[0.6rem] !tracking-[0.04em] ${
              activo(e) ? "bg-chocolate text-crema" : "text-chocolate"
            }`}
          >
            {e.etiqueta}
          </Link>
        ))}
      </nav>
    </>
  );
}
