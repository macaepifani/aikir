"use client";

import { useEffect, useRef, useState } from "react";
import type { CartItem } from "@/domain/cart";
import { validarCarrito, type RespuestaValidacion } from "./api";
import { useCart } from "./useCart";

export type EstadoCarrito =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "ok"; datos: RespuestaValidacion; avisos: string[] };

const clave = (items: CartItem[]) => items.map((i) => `${i.variantId}:${i.cantidad}`).join("|");

/**
 * Valida el carrito contra el servidor cada vez que cambia y lo corrige si hace falta
 * (quita lo que ya no está disponible y ajusta cantidades al stock). Devuelve precios vigentes.
 */
export function useCarritoValidado() {
  const { items, reemplazar, ...resto } = useCart();
  const [estado, setEstado] = useState<EstadoCarrito>({ estado: "cargando" });
  const [intento, setIntento] = useState(0);
  const ultimo = useRef("");

  useEffect(() => {
    if (items.length === 0) return;
    const k = clave(items);
    if (k === ultimo.current && intento === 0) return;
    let cancelado = false;
    setEstado((e) => (e.estado === "ok" ? e : { estado: "cargando" }));
    validarCarrito(items)
      .then((datos) => {
        if (cancelado) return;
        const avisos: string[] = [];
        if (datos.problemas.some((p) => p.motivo === "no_disponible")) {
          avisos.push("Algunos productos ya no están disponibles y se quitaron del carrito.");
        }
        if (datos.problemas.some((p) => p.motivo === "stock_insuficiente")) {
          avisos.push("No hay más unidades de algunos talles. Ajustamos las cantidades.");
        }
        const corregido = items
          .map((i) => {
            const l = datos.lineas.find((x) => x.variantId === i.variantId);
            return l ? { ...i, cantidad: l.cantidad } : null;
          })
          .filter((i): i is CartItem => i !== null);
        ultimo.current = clave(corregido);
        if (clave(corregido) !== k) reemplazar(corregido);
        setEstado({ estado: "ok", datos, avisos });
      })
      .catch(() => {
        if (!cancelado) setEstado({ estado: "error" });
      });
    return () => {
      cancelado = true;
    };
  }, [items, intento, reemplazar]);

  return {
    items,
    estado:
      items.length === 0
        ? ({
            estado: "ok",
            datos: { total: 0, lineas: [], problemas: [] },
            avisos: [],
          } as EstadoCarrito)
        : estado,
    reintentar: () => {
      ultimo.current = "";
      setIntento((n) => n + 1);
    },
    ...resto,
  };
}
