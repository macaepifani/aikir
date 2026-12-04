import { precioVigente } from "./catalog";
import type { CatalogSnapshot } from "./types";

export interface LineaPedido {
  variantId: string;
  productoId: string;
  slug: string;
  nombre: string;
  talle: string;
  color: string;
  codigoColor: string | null;
  /** Clave pública de la foto principal, o null */
  imagen: string | null;
  cantidad: number;
  /** Precio vigente (con oferta si corresponde), calculado por el servidor */
  precioUnitario: number;
  subtotal: number;
}

export type MotivoProblema = "no_disponible" | "stock_insuficiente";

export interface ProblemaPedido {
  variantId: string;
  motivo: MotivoProblema;
}

export interface ResultadoValidacion {
  lineas: LineaPedido[];
  total: number;
  problemas: ProblemaPedido[];
}

export interface SolicitudLinea {
  variantId: string;
  cantidad: number;
}

/**
 * Recalcula todo en el servidor: existencia, estado activo, stock, precios, subtotales y total.
 * - Variante inexistente, inactiva, sin stock o de un producto no publicado: se quita («no_disponible»).
 * - Cantidad mayor al stock: se ajusta al máximo disponible («stock_insuficiente»).
 * El stock nunca se modifica.
 */
export function validarPedido(
  snapshot: CatalogSnapshot,
  solicitud: SolicitudLinea[],
): ResultadoValidacion {
  const pedido = new Map<string, number>();
  for (const { variantId, cantidad } of solicitud) {
    pedido.set(variantId, (pedido.get(variantId) ?? 0) + cantidad);
  }

  const lineas: LineaPedido[] = [];
  const problemas: ProblemaPedido[] = [];

  for (const [variantId, pedida] of pedido) {
    const variante = snapshot.variantes.find((v) => v.id === variantId);
    const producto = variante && snapshot.productos.find((p) => p.id === variante.productoId);
    const cantidadValida = Number.isInteger(pedida) && pedida > 0;
    if (
      !variante ||
      !producto ||
      !cantidadValida ||
      !variante.activo ||
      variante.stock <= 0 ||
      !producto.activo ||
      producto.eliminado
    ) {
      problemas.push({ variantId, motivo: "no_disponible" });
      continue;
    }

    let cantidad = pedida;
    if (pedida > variante.stock) {
      cantidad = variante.stock;
      problemas.push({ variantId, motivo: "stock_insuficiente" });
    }

    const foto = snapshot.imagenes
      .filter((i) => i.productoId === producto.id)
      .sort((a, b) => Number(b.esPrincipal) - Number(a.esPrincipal) || a.orden - b.orden)[0];
    const precioUnitario = precioVigente(producto);
    lineas.push({
      variantId,
      productoId: producto.id,
      slug: producto.slug,
      nombre: producto.nombre,
      talle: variante.talle,
      color: variante.color,
      codigoColor: variante.codigoColor,
      imagen: foto?.clavePublica ?? null,
      cantidad,
      precioUnitario,
      subtotal: precioUnitario * cantidad,
    });
  }

  return { lineas, total: lineas.reduce((s, l) => s + l.subtotal, 0), problemas };
}
