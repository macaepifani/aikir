import { z } from "zod";
import { contextoImagenes, json, leerJson, responderError } from "../../contexto";

const schema = z.object({
  productoId: z.string(),
  imagenId: z.string(),
  /** El original solo se borra si se pide de forma explícita */
  borrarOriginal: z.boolean().default(false),
});

export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoImagenes(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { productoId, imagenId, borrarOriginal } = schema.parse(await leerJson(request));
    await ctx.servicio.quitar(productoId, imagenId, borrarOriginal);
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
