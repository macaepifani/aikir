import { z } from "zod";
import { contextoImagenes, json, leerJson, responderError } from "../../contexto";

const schema = z.object({ productoId: z.string(), imagenId: z.string() });

/** Descarta una foto subida que todavía no se aprobó. */
export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoImagenes(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { productoId, imagenId } = schema.parse(await leerJson(request));
    await ctx.servicio.descartar(productoId, imagenId);
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
