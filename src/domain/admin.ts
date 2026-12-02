import { variantesComprables } from "./catalog";
import type { CatalogSnapshot, Product } from "./types";

export interface ResumenAdmin {
  activos: number;
  /** Productos publicados sin ninguna variante con stock */
  sinStock: number;
  destacados: number;
  ultimosModificados: Product[];
}

export type EstadoStock = "agotado" | "ok";

/** Stock total de las variantes activas de un producto. */
export const stockTotal = (s: CatalogSnapshot, productoId: string): number =>
  variantesComprables(s.variantes.filter((v) => v.productoId === productoId)).reduce(
    (suma, v) => suma + v.stock,
    0,
  );

export function estadoStock(total: number): EstadoStock {
  return total <= 0 ? "agotado" : "ok";
}

export function calcularResumen(s: CatalogSnapshot): ResumenAdmin {
  const vigentes = s.productos.filter((p) => !p.eliminado);
  const publicados = vigentes.filter((p) => p.activo);
  const estados = publicados.map((p) => estadoStock(stockTotal(s, p.id)));
  return {
    activos: publicados.length,
    sinStock: estados.filter((e) => e === "agotado").length,
    destacados: publicados.filter((p) => p.destacado).length,
    ultimosModificados: [...vigentes]
      .sort((a, b) => b.fechaActualizacion.localeCompare(a.fechaActualizacion))
      .slice(0, 5),
  };
}
