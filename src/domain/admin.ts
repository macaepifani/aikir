import { variantesComprables } from "./catalog";
import type { CatalogSnapshot, Product } from "./types";

export interface ResumenAdmin {
  activos: number;
  /** Productos publicados sin ninguna variante con stock */
  sinStock: number;
  /** Publicados con stock total entre 1 y el umbral; null si el umbral no está configurado */
  stockBajo: number | null;
  destacados: number;
  ultimosModificados: Product[];
}

export type EstadoStock = "agotado" | "bajo" | "ok";

/** Stock total de las variantes activas de un producto. */
export const stockTotal = (s: CatalogSnapshot, productoId: string): number =>
  variantesComprables(s.variantes.filter((v) => v.productoId === productoId)).reduce(
    (suma, v) => suma + v.stock,
    0,
  );

export function estadoStock(total: number, umbral: number | undefined): EstadoStock {
  if (total <= 0) return "agotado";
  return umbral !== undefined && total <= umbral ? "bajo" : "ok";
}

export function calcularResumen(s: CatalogSnapshot, umbral: number | undefined): ResumenAdmin {
  const vigentes = s.productos.filter((p) => !p.eliminado);
  const publicados = vigentes.filter((p) => p.activo);
  const estados = publicados.map((p) => estadoStock(stockTotal(s, p.id), umbral));
  return {
    activos: publicados.length,
    sinStock: estados.filter((e) => e === "agotado").length,
    stockBajo: umbral === undefined ? null : estados.filter((e) => e === "bajo").length,
    destacados: publicados.filter((p) => p.destacado).length,
    ultimosModificados: [...vigentes]
      .sort((a, b) => b.fechaActualizacion.localeCompare(a.fechaActualizacion))
      .slice(0, 5),
  };
}
