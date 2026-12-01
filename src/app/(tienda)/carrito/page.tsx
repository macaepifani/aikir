import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Carrito" };

export default function Carrito() {
  return (
    <div className="contenedor flex flex-col items-start gap-6 py-20">
      <h1 className="text-5xl md:text-7xl">Carrito</h1>
      <p className="max-w-md text-taupe">El carrito todavía no está habilitado (Etapa 3).</p>
      <ButtonLink href="/productos" variante="secundario">
        Ver productos
      </ButtonLink>
    </div>
  );
}
