import { contextoImagenes, responderError } from "../../contexto";

/**
 * Muestra en el panel una vista previa u original PRIVADO (nunca públicos hasta aprobar).
 * Solo sirve archivos del producto indicado, con rutas validadas.
 */
export async function GET(request: Request): Promise<Response> {
  const ctx = await contextoImagenes(request);
  if (ctx instanceof Response) return ctx;
  try {
    const url = new URL(request.url);
    const objeto = await ctx.servicio.leerPrivado(
      url.searchParams.get("productoId") ?? "",
      url.searchParams.get("clave") ?? "",
    );
    return new Response(objeto.cuerpo, {
      headers: {
        "Content-Type": objeto.tipoContenido,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return responderError(e);
  }
}
