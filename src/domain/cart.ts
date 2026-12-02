/**
 * Carrito: reglas puras. Cada ítem se identifica por producto + variante y NO guarda precios
 * (los decide el servidor al validar).
 */
export interface CartItem {
  productId: string;
  variantId: string;
  cantidad: number;
}

export const MAX_CANTIDAD_POR_LINEA = 99;
export const MAX_LINEAS = 50;

const limitar = (n: number) => Math.min(MAX_CANTIDAD_POR_LINEA, Math.max(0, Math.floor(n)));

export function agregarItem(items: CartItem[], nuevo: CartItem): CartItem[] {
  const cantidad = limitar(nuevo.cantidad);
  if (cantidad === 0) return items;
  const existente = items.find((i) => i.variantId === nuevo.variantId);
  if (existente) {
    return items.map((i) =>
      i.variantId === nuevo.variantId ? { ...i, cantidad: limitar(i.cantidad + cantidad) } : i,
    );
  }
  if (items.length >= MAX_LINEAS) return items;
  return [...items, { ...nuevo, cantidad }];
}

/** Fija la cantidad de una línea; con 0 o menos la quita. */
export function cambiarCantidad(
  items: CartItem[],
  variantId: string,
  cantidad: number,
): CartItem[] {
  const c = limitar(cantidad);
  if (c === 0) return quitarItem(items, variantId);
  return items.map((i) => (i.variantId === variantId ? { ...i, cantidad: c } : i));
}

export const quitarItem = (items: CartItem[], variantId: string): CartItem[] =>
  items.filter((i) => i.variantId !== variantId);

export const totalUnidades = (items: CartItem[]): number =>
  items.reduce((suma, i) => suma + i.cantidad, 0);

/** Lee lo guardado en localStorage descartando todo lo que no tenga la forma esperada. */
export function leerCarritoGuardado(crudo: string | null): CartItem[] {
  if (!crudo) return [];
  try {
    const dato: unknown = JSON.parse(crudo);
    if (!Array.isArray(dato)) return [];
    let items: CartItem[] = [];
    for (const x of dato) {
      if (
        x &&
        typeof x === "object" &&
        typeof (x as CartItem).productId === "string" &&
        typeof (x as CartItem).variantId === "string" &&
        Number.isFinite((x as CartItem).cantidad)
      ) {
        const { productId, variantId, cantidad } = x as CartItem;
        items = agregarItem(items, { productId, variantId, cantidad });
      }
    }
    return items;
  } catch {
    return [];
  }
}
