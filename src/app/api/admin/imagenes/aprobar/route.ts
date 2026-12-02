import { z } from "zod";
import { contextoImagenes, json, leerJson, responderError } from "../../contexto";

const schema = z.object({
  productoId: z.string(),
  imagenId: z.string(),
  tipo: z.enum(["optimizada", "sin_fondo"]),
});

/** Publica la versión elegida y registra la foto en la planilla (recién acá se escribe en Sheets). */
export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoImagenes(request);
  if (ctx instanceof Response) return ctx;
  try {
    const datos = schema.parse(await leerJson(request));
    const imagen = await ctx.servicio.aprobar(datos);
    return json({ id: imagen.id, orden: imagen.orden, esPrincipal: imagen.esPrincipal });
  } catch (e) {
    return responderError(e);
  }
}
