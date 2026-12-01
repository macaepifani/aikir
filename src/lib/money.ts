const formato = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

/** Formatea un entero en pesos argentinos. Los precios siempre son enteros (ver CLAUDE.md). */
export function formatearPrecio(valor: number): string {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new RangeError("El precio debe ser un entero mayor o igual a 0");
  }
  return formato.format(valor).replaceAll(String.fromCharCode(160), " ");
}
