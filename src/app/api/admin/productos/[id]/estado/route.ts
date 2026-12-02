import { z } from "zod";
import { contextoAdmin, json, leerJson, responderError } from "../../../contexto";

type Contexto = { params: Promise<{ id: string }> };

const schema = z.object({
  accion: z.enum(["publicar", "despublicar", "eliminar", "restaurar"]),
  expectedUpdatedAt: z.string().min(1),
});

/** Publicar, despublicar, eliminar (baja lógica) o restaurar un producto. */
export async function POST(request: Request, { params }: Contexto): Promise<Response> {
  const ctx = await contextoAdmin(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const { accion, expectedUpdatedAt } = schema.parse(await leerJson(request));
    if (accion === "publicar") await ctx.servicio.cambiarPublicacion(id, true, expectedUpdatedAt);
    else if (accion === "despublicar")
      await ctx.servicio.cambiarPublicacion(id, false, expectedUpdatedAt);
    else if (accion === "eliminar") await ctx.servicio.eliminarProducto(id, expectedUpdatedAt);
    else await ctx.servicio.restaurarProducto(id, expectedUpdatedAt);
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
