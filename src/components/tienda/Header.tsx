"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SITE } from "@/config/site";
import { useCart } from "@/features/cart/useCart";
import { Logo } from "./Logo";

export function Header() {
  const [abierto, setAbierto] = useState(false);
  const { unidades } = useCart();

  useEffect(() => {
    document.body.style.overflow = abierto ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [abierto]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-beige/80 bg-crema/85 backdrop-blur-md">
        <div className="contenedor flex h-16 items-center justify-between md:h-20">
          <button
            type="button"
            className="-ml-3 inline-flex size-12 items-center justify-center md:hidden"
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={abierto}
            aria-controls="menu-movil"
            onClick={() => setAbierto((v) => !v)}
          >
            <span className="relative block h-3 w-6" aria-hidden>
              <span
                className={`absolute left-0 h-px w-6 bg-chocolate transition-all duration-300 ${abierto ? "top-1.5 rotate-45" : "top-0"}`}
              />
              <span
                className={`absolute left-0 h-px w-6 bg-chocolate transition-all duration-300 ${abierto ? "top-1.5 -rotate-45" : "top-3"}`}
              />
            </span>
          </button>

          <Link href="/" aria-label="AIKIR, inicio" onClick={() => setAbierto(false)}>
            <Logo className="h-8 w-auto md:h-10" />
          </Link>

          <nav aria-label="Principal" className="hidden items-center gap-10 md:flex">
            {SITE.navegacion.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="etiqueta relative py-2 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-chocolate after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {item.etiqueta}
              </Link>
            ))}
          </nav>

          <Link
            href="/carrito"
            aria-label={
              unidades > 0
                ? `Ver carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`
                : "Ver carrito"
            }
            className="-mr-3 inline-flex size-12 items-center justify-center relative"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden
            >
              <path d="M5 8h14l-1 12H6L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
          </Link>
        </div>
      </header>

      {/* Fuera del <header>: su backdrop-blur crearía un contenedor para los hijos fixed y recortaría el menú */}
      <div
        id="menu-movil"
        hidden={!abierto}
        className="fixed inset-x-0 top-16 bottom-0 z-30 bg-negro text-crema md:hidden"
      >
        <nav aria-label="Menú móvil" className="contenedor flex flex-col gap-2 pt-10">
          {SITE.navegacion.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setAbierto(false)}
              className="font-display border-b border-white/10 py-5 text-4xl"
            >
              {item.etiqueta}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
