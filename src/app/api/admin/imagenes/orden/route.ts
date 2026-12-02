import { z } from "zod";
import { contextoImagenes, json, leerJson, responderError } from "../../contexto";

const schema = z.object({
  productoId: z.string(),
  ids: z.array(z.string()).min(1).max(30),
  principalId: z.string(),
});

export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoImagenes(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { productoId, ids, principalId } = schema.parse(await leerJson(request));
    await ctx.servicio.ordenar(productoId, ids, principalId);
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
