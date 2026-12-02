import { dentroDelLimite, type Limitador } from "@/integrations/cloudflare/rate-limit";

/** IP del visitante según Cloudflare; si falta, todos comparten un único cubo (más estricto). */
export function claveDeSolicitud(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "sin-ip";
}

/**
 * Límite de solicitudes por IP. Devuelve una respuesta 429 si se superó, o null si puede seguir.
 * El mensaje es genérico y no revela detalles internos.
 */
export async function aplicarLimite(
  request: Request,
  limitador: Limitador,
): Promise<Response | null> {
  if (await dentroDelLimite(limitador, `${limitador}:${claveDeSolicitud(request)}`)) return null;
  return Response.json(
    { error: "Demasiadas solicitudes. Esperá un momento e intentá de nuevo." },
    { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
  );
}
