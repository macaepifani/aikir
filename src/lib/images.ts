/**
 * URL pública de una foto a partir de su ruta dentro de R2.
 * Las columnas url_* de la planilla guardan la ruta, no la URL completa (decisión D4).
 */
export function urlImagen(clave: string | null, baseUrl: string | undefined): string | null {
  if (!clave || !baseUrl) return null;
  return `${baseUrl.replace(/\/+$/, "")}/${clave.replace(/^\/+/, "")}`;
}
