const ALFABETO = "abcdefghijklmnopqrstuvwxyz0123456789";

/** ID con prefijo (`prd_`, `var_`, `img_`, `cat_`). Se genera una sola vez al crear la fila y no cambia nunca. */
export function generarId(prefijo: "prd" | "var" | "img" | "cat", largo = 10): string {
  const bytes = crypto.getRandomValues(new Uint8Array(largo));
  let sufijo = "";
  for (const b of bytes) sufijo += ALFABETO[b % ALFABETO.length];
  return `${prefijo}_${sufijo}`;
}

/** «Calza Larga Negra» → «calza-larga-negra» (sin tildes ni símbolos). */
export function slugificar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}
