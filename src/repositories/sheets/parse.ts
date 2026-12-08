import type { CatalogSnapshot } from "@/domain/types";
import { COLUMNAS_OPCIONALES, ENCABEZADOS, mappers, type Pestana } from "./schema";

export type Celda = string | number | boolean | null;

export interface Incidencia {
  pestana: Pestana;
  /** Número de fila en la planilla (la 1 son los encabezados) */
  fila: number;
  mensaje: string;
}

export class EsquemaInvalidoError extends Error {
  constructor(pestana: Pestana, detalle: string) {
    super(`Pestaña «${pestana}»: ${detalle}`);
    this.name = "EsquemaInvalidoError";
  }
}

type Resultado<K extends Pestana> = {
  items: ReturnType<(typeof mappers)[K]>[];
  incidencias: Incidencia[];
};

/**
 * Convierte las filas crudas de una pestaña en objetos validados.
 * Los encabezados deben coincidir exactamente (falla con error claro si no).
 * Una fila inválida se omite y se informa como incidencia; no tira abajo la tienda.
 */
export function parsearPestana<K extends Pestana>(
  pestana: K,
  valores: Celda[][] | undefined,
): Resultado<K> {
  const esperados = ENCABEZADOS[pestana];
  const [encabezados, ...filas] = valores ?? [];
  if (!encabezados) throw new EsquemaInvalidoError(pestana, "la planilla no tiene encabezados");

  const reales = encabezados.map((h) => String(h ?? "").trim());
  // Se aceptan planillas a las que todavía les falta alguna columna opcional del final
  const minimo = esperados.length - (COLUMNAS_OPCIONALES[pestana] ?? 0);
  const coincide =
    reales.length >= minimo &&
    reales.length <= esperados.length &&
    reales.every((h, i) => h === esperados[i]);
  if (!coincide) {
    throw new EsquemaInvalidoError(
      pestana,
      `los encabezados no coinciden. Esperados (el final puede faltar si es opcional): ${esperados.join(", ")}. Encontrados: ${reales.join(", ")}`,
    );
  }

  const items: Resultado<K>["items"] = [];
  const incidencias: Incidencia[] = [];
  const idsVistos = new Set<string>();

  filas.forEach((fila, i) => {
    const numeroFila = i + 2;
    if (fila.every((c) => c === "" || c === null || c === undefined)) return;
    const objeto = Object.fromEntries(esperados.map((h, col) => [h, fila[col] ?? ""]));
    try {
      const item = mappers[pestana](objeto) as Resultado<K>["items"][number];
      const id = (item as { id: string }).id;
      if (idsVistos.has(id)) {
        incidencias.push({ pestana, fila: numeroFila, mensaje: `id duplicado: ${id}` });
        return;
      }
      idsVistos.add(id);
      items.push(item);
    } catch (e) {
      incidencias.push({ pestana, fila: numeroFila, mensaje: resumirError(e) });
    }
  });

  return { items, incidencias };
}

function resumirError(e: unknown): string {
  if (e && typeof e === "object" && "issues" in e) {
    const issues = (e as { issues: { path: PropertyKey[]; message: string }[] }).issues;
    return issues.map((i) => `${i.path.map(String).join(".")}: ${i.message}`).join("; ");
  }
  return e instanceof Error ? e.message : "error desconocido";
}

/** Arma el snapshot validando las referencias entre pestañas. */
export function construirSnapshot(
  crudo: Record<Pestana, Celda[][] | undefined>,
  ahora: Date = new Date(),
): { snapshot: CatalogSnapshot; incidencias: Incidencia[] } {
  const cat = parsearPestana("Categorias", crudo.Categorias);
  const prod = parsearPestana("Productos", crudo.Productos);
  const vari = parsearPestana("Variantes", crudo.Variantes);
  const imag = parsearPestana("Imagenes", crudo.Imagenes);
  const incidencias = [
    ...cat.incidencias,
    ...prod.incidencias,
    ...vari.incidencias,
    ...imag.incidencias,
  ];

  // Categorías en dos niveles: una subcategoría solo puede colgar de una categoría principal existente
  const principales = new Set(cat.items.filter((c) => c.padreId === null).map((c) => c.id));
  const slugsCategoria = new Set<string>();
  const categorias = cat.items.filter((c) => {
    if (c.padreId !== null && !principales.has(c.padreId)) {
      incidencias.push({
        pestana: "Categorias",
        fila: 0,
        mensaje: `${c.id}: categoria_padre_id inválida (${c.padreId}); debe ser una categoría principal existente`,
      });
      return false;
    }
    if (slugsCategoria.has(c.slug)) {
      incidencias.push({ pestana: "Categorias", fila: 0, mensaje: `slug duplicado: ${c.slug}` });
      return false;
    }
    slugsCategoria.add(c.slug);
    return true;
  });
  const idsCategoria = new Set(categorias.map((c) => c.id));

  const slugsProducto = new Set<string>();
  const validos = prod.items.filter((p) => {
    if (!idsCategoria.has(p.categoriaId)) {
      incidencias.push({
        pestana: "Productos",
        fila: 0,
        mensaje: `${p.id}: categoria_id inexistente (${p.categoriaId})`,
      });
      return false;
    }
    if (slugsProducto.has(p.slug)) {
      incidencias.push({ pestana: "Productos", fila: 0, mensaje: `slug duplicado: ${p.slug}` });
      return false;
    }
    slugsProducto.add(p.slug);
    return true;
  });

  // Una categoría adicional inexistente se ignora; no deja el producto fuera de la tienda
  const productos = validos.map((p) => {
    const extras = p.categoriasExtraIds.filter((id) => idsCategoria.has(id));
    if (extras.length < p.categoriasExtraIds.length) {
      incidencias.push({
        pestana: "Productos",
        fila: 0,
        mensaje: `${p.id}: categorias_extra con ids inexistentes`,
      });
    }
    return { ...p, categoriasExtraIds: extras };
  });

  const idsProducto = new Set(productos.map((p) => p.id));
  const combinaciones = new Set<string>();
  const variantes = vari.items.filter((v) => {
    const clave = `${v.productoId}|${v.talle.toLowerCase()}|${v.color.toLowerCase()}`;
    if (!idsProducto.has(v.productoId)) {
      incidencias.push({
        pestana: "Variantes",
        fila: 0,
        mensaje: `${v.id}: producto_id inexistente (${v.productoId})`,
      });
      return false;
    }
    if (combinaciones.has(clave)) {
      incidencias.push({
        pestana: "Variantes",
        fila: 0,
        mensaje: `${v.id}: combinación talle/color repetida en ${v.productoId}`,
      });
      return false;
    }
    combinaciones.add(clave);
    return true;
  });

  const imagenes = imag.items.filter((im) => {
    if (idsProducto.has(im.productoId)) return true;
    incidencias.push({
      pestana: "Imagenes",
      fila: 0,
      mensaje: `${im.id}: producto_id inexistente (${im.productoId})`,
    });
    return false;
  });

  return {
    snapshot: { generadoEn: ahora.toISOString(), productos, variantes, imagenes, categorias },
    incidencias,
  };
}
