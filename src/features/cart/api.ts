import type { CartItem } from "@/domain/cart";
import type { LineaPedido, ProblemaPedido } from "@/domain/checkout";

export type LineaVista = Omit<LineaPedido, "imagen"> & { imagenUrl: string | null };

export interface RespuestaValidacion {
  total: number;
  lineas: LineaVista[];
  problemas: ProblemaPedido[];
}

export class ErrorDeRed extends Error {}

/** Envía al servidor solo variante y cantidad; el servidor devuelve precios y totales vigentes. */
export async function validarCarrito(items: CartItem[]): Promise<RespuestaValidacion> {
  let res: Response;
  try {
    res = await fetch("/api/checkout/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map(({ variantId, cantidad }) => ({ variantId, cantidad })),
      }),
    });
  } catch {
    throw new ErrorDeRed("Sin conexión");
  }
  if (!res.ok) throw new ErrorDeRed(`Error ${res.status}`);
  return (await res.json()) as RespuestaValidacion;
}
