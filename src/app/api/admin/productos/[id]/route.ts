import { actualizarProductoSchema } from "@/validation/admin";
import { contextoAdmin, json, leerJson, responderError } from "../../contexto";

type Contexto = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Contexto): Promise<Response> {
  const ctx = await contextoAdmin(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    const entrada = actualizarProductoSchema.parse(await leerJson(request));
    await ctx.servicio.actualizarProducto(id, entrada);
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
