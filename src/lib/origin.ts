/**
 * Verifica que una solicitud venga del propio sitio (CORS/Origin). Solo se aceptan
 * `Origin` o, si falta, `Referer` del mismo host; si no hay ninguno, se rechaza.
 */
export function esOrigenPermitido(
  headers: Headers,
  siteUrl: string,
  hostSolicitud: string,
): boolean {
  const permitidos = new Set<string>();
  try {
    permitidos.add(new URL(siteUrl).host);
  } catch {
    /* SITE_URL inválida: solo vale el host de la solicitud */
  }
  permitidos.add(hostSolicitud);

  const origen = headers.get("origin") ?? headers.get("referer");
  if (!origen) return false;
  try {
    return permitidos.has(new URL(origen).host);
  } catch {
    return false;
  }
}
