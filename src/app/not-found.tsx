import type { Metadata } from "next";
import { Footer } from "@/components/tienda/Footer";
import { Header } from "@/components/tienda/Header";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NoEncontrada() {
  return (
    <>
      <Header />
      <main className="contenedor flex min-h-[60dvh] flex-col items-start justify-center gap-6 py-20">
        <p className="etiqueta text-marron">Error 404</p>
        <h1 className="text-5xl md:text-7xl">Esta página no existe</h1>
        <p className="max-w-md text-taupe">
          Puede que el producto ya no esté disponible o que el enlace haya cambiado.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/productos">Ver productos</ButtonLink>
          <ButtonLink href="/" variante="secundario">
            Ir al inicio
          </ButtonLink>
        </div>
      </main>
      <Footer />
    </>
  );
}
