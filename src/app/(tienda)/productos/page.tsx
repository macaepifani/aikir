import type { Metadata } from "next";
import { getEnv } from "@/config/env";
import { conCatalogo } from "@/services/catalog";
import { CatalogoFiltrable } from "@/components/tienda/CatalogoFiltrable";
import { EstadoVacio } from "@/components/tienda/EstadoVacio";

export const metadata: Metadata = { title: "Productos" };
export const revalidate = 300;

export default async function Productos() {
  const resultado = await conCatalogo((c) => c.catalogo());
  const { PUBLIC_IMAGES_BASE_URL } = getEnv();

  return (
    <div className="contenedor py-12 md:py-20">
      <div className="mb-10 flex flex-col gap-3 md:mb-14">
        <p className="etiqueta text-marron">Catálogo</p>
        <h1 className="text-5xl md:text-7xl">Productos</h1>
      </div>
      {resultado.estado !== "ok" ? (
        <EstadoVacio motivo={resultado.estado} />
      ) : resultado.datos.items.length === 0 ? (
        <EstadoVacio motivo="sin-productos" />
      ) : (
        <CatalogoFiltrable {...resultado.datos} imagenesBase={PUBLIC_IMAGES_BASE_URL} />
      )}
    </div>
  );
}
