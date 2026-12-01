import type { Metadata } from "next";
import { productosMarcador } from "@/lib/marcadores";
import { ProductGrid } from "@/components/tienda/ProductGrid";

export const metadata: Metadata = { title: "Productos" };
export const revalidate = 300;

export default function Productos() {
  return (
    <div className="contenedor py-12 md:py-20">
      <div className="mb-10 flex flex-col gap-3 md:mb-14">
        <p className="etiqueta text-marron">Catálogo</p>
        <h1 className="text-5xl md:text-7xl">Productos</h1>
        <p className="etiqueta text-taupe">
          Vista de maquetación: el catálogo real y los filtros llegan en la Etapa 2.
        </p>
      </div>
      <ProductGrid productos={productosMarcador(8)} />
    </div>
  );
}
