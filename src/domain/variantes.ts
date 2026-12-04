/**
 * Variantes: talle, color y tono son OPCIONALES. Una mochila no tiene talle; una prenda estampada con
 * varios colores no tiene un único tono. Un producto sin talle ni color tiene una sola variante («Única»).
 */

interface DatosVariante {
  talle: string;
  color: string;
}

/** «Negro · M», «Negro», «M» o «Única» si no tiene ni color ni talle. */
export function etiquetaVariante({ talle, color }: DatosVariante): string {
  const partes = [color.trim(), talle.trim()].filter(Boolean);
  return partes.length > 0 ? partes.join(" · ") : "Única";
}

/** Igual que la anterior pero con la palabra «Talle» («Negro · Talle M»), para carrito y resumen. */
export function descripcionVariante({ talle, color }: DatosVariante): string {
  const partes = [color.trim(), talle.trim() ? `Talle ${talle.trim()}` : ""].filter(Boolean);
  return partes.join(" · ");
}

/** Clave para detectar combinaciones repetidas dentro de un mismo producto. */
export const claveCombinacion = ({ talle, color }: DatosVariante): string =>
  `${talle.trim().toLowerCase()}|${color.trim().toLowerCase()}`;

export interface VarianteSeleccionable {
  id: string;
  talle: string;
  color: string;
  codigoColor: string | null;
}

/** Colores distintos del producto, en el orden en que aparecen. Las variantes sin color no aportan opción. */
export function opcionesDeColor(
  variantes: VarianteSeleccionable[],
): { nombre: string; codigo: string | null }[] {
  const porNombre = new Map<string, string | null>();
  for (const v of variantes) {
    const nombre = v.color.trim();
    if (!nombre) continue;
    // Se conserva el primer tono que tenga el color (puede que otra variante lo traiga)
    if (!porNombre.has(nombre) || (porNombre.get(nombre) === null && v.codigoColor)) {
      porNombre.set(nombre, v.codigoColor);
    }
  }
  return [...porNombre].map(([nombre, codigo]) => ({ nombre, codigo }));
}

/** Talles con stock para un color. Vacío si ese color no se vende por talle (ej. una mochila). */
export function tallesDeColor(variantes: VarianteSeleccionable[], color: string): string[] {
  return [
    ...new Set(
      variantes
        .filter((v) => v.color.trim() === color)
        .map((v) => v.talle.trim())
        .filter(Boolean),
    ),
  ];
}

/** Color con el que arranca el selector: el primero, o vacío si el producto no tiene colores. */
export const colorInicial = (variantes: VarianteSeleccionable[]): string =>
  opcionesDeColor(variantes)[0]?.nombre ?? "";

/**
 * Variante elegida según color y talle. Si el color no se vende por talle, queda resuelta sola;
 * si se vende por talle y todavía no se eligió uno, devuelve null.
 */
export function resolverVariante(
  variantes: VarianteSeleccionable[],
  color: string,
  talle: string | null,
): VarianteSeleccionable | null {
  const delColor = variantes.filter((v) => v.color.trim() === color);
  if (tallesDeColor(variantes, color).length === 0) return delColor[0] ?? null;
  if (!talle) return null;
  return delColor.find((v) => v.talle.trim() === talle) ?? null;
}
