import type { Category, Product, ProductImage, ProductVariant } from "@/domain/types";
import type { Celda } from "./parse";
import { ENCABEZADOS, type Pestana } from "./schema";

/** Letra de columna para n columnas (1 → A, 13 → M). */
export const letra = (n: number): string => String.fromCharCode(64 + n);

/** Rango A1 de una fila completa de la pestaña, ej. «Productos!A5:M5». */
export function rangoFila(pestana: Pestana, fila: number): string {
  return `${pestana}!A${fila}:${letra(ENCABEZADOS[pestana].length)}${fila}`;
}

/** id → número de fila en la planilla (la fila 1 son los encabezados). */
export function indiceFilas(valores: Celda[][] | undefined): Map<string, number> {
  const indice = new Map<string, number>();
  (valores ?? []).forEach((fila, i) => {
    const id = fila[0];
    if (i > 0 && typeof id === "string" && id !== "") indice.set(id, i + 1);
  });
  return indice;
}

/** Primera fila libre al final de la pestaña. */
export const siguienteFila = (valores: Celda[][] | undefined): number =>
  Math.max(1, (valores ?? []).length) + 1;

export const filaProducto = (p: Product): Celda[] => [
  p.id,
  p.nombre,
  p.slug,
  p.descripcion,
  p.categoriaId,
  p.precio,
  p.precioOferta ?? "",
  p.destacado,
  p.nuevo,
  p.activo,
  p.eliminado,
  p.fechaCreacion,
  p.fechaActualizacion,
  p.categoriasExtraIds.join(","),
];

export const filaVariante = (v: ProductVariant): Celda[] => [
  v.id,
  v.productoId,
  v.talle,
  v.color,
  v.codigoColor ?? "",
  v.stock,
  v.activo,
  v.fechaActualizacion,
];

export const filaCategoria = (c: Category): Celda[] => [
  c.id,
  c.nombre,
  c.slug,
  c.descripcion,
  c.imagen ?? "",
  c.orden,
  c.activo,
  c.padreId ?? "",
];

export const filaImagen = (i: ProductImage): Celda[] => [
  i.id,
  i.productoId,
  i.claveOriginal,
  i.claveProcesada,
  i.clavePublica,
  i.orden,
  i.esPrincipal,
  i.tipo,
  i.fechaCarga,
];

/** Fila vacía de la pestaña: así se «quita» una foto sin desplazar las demás filas de la planilla. */
export const filaVacia = (pestana: Pestana): Celda[] => ENCABEZADOS[pestana].map(() => "");
