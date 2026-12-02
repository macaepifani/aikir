"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  agregarItem,
  cambiarCantidad,
  quitarItem,
  totalUnidades,
  type CartItem,
} from "@/domain/cart";
import { validarCarrito } from "./api";
import { guardarItems, obtenerItems, obtenerItemsServidor, suscribir } from "./cart-store";

export type ResultadoAgregar = { ok: true } | { ok: false; mensaje: string; agregado: boolean };

export function useCart() {
  const items = useSyncExternalStore(suscribir, obtenerItems, obtenerItemsServidor);

  const cambiar = useCallback(
    (variantId: string, cantidad: number) =>
      guardarItems(cambiarCantidad(obtenerItems(), variantId, cantidad)),
    [],
  );
  const quitar = useCallback(
    (variantId: string) => guardarItems(quitarItem(obtenerItems(), variantId)),
    [],
  );
  const vaciar = useCallback(() => guardarItems([]), []);
  const reemplazar = useCallback((nuevos: CartItem[]) => guardarItems(nuevos), []);

  /**
   * Agrega al carrito solo si el servidor confirma que hay stock. Si la cantidad total supera
   * lo disponible, se ajusta al máximo y se avisa sin mostrar cantidades.
   */
  const agregar = useCallback(async (nuevo: CartItem): Promise<ResultadoAgregar> => {
    const propuesto = agregarItem(obtenerItems(), nuevo);
    let r;
    try {
      r = await validarCarrito(propuesto);
    } catch {
      return {
        ok: false,
        mensaje: "No pudimos agregar el producto. Revisá tu conexión.",
        agregado: false,
      };
    }
    const linea = r.lineas.find((l) => l.variantId === nuevo.variantId);
    if (!linea) {
      return { ok: false, mensaje: "Este producto ya no está disponible.", agregado: false };
    }
    const ajustado = propuesto
      .map((i) => {
        const l = r.lineas.find((x) => x.variantId === i.variantId);
        return l ? { ...i, cantidad: l.cantidad } : null;
      })
      .filter((i): i is CartItem => i !== null);
    guardarItems(ajustado);
    const recortado = r.problemas.some(
      (p) => p.variantId === nuevo.variantId && p.motivo === "stock_insuficiente",
    );
    return recortado
      ? { ok: false, mensaje: "No hay más unidades de este talle.", agregado: true }
      : { ok: true };
  }, []);

  return {
    items,
    unidades: totalUnidades(items),
    agregar,
    cambiar,
    quitar,
    vaciar,
    reemplazar,
  };
}
