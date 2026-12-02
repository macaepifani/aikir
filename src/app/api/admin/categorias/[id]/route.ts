import { categoriaInputSchema } from "@/validation/admin";
import { contextoAdmin, json, leerJson, responderError } from "../../contexto";

type Contexto = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Contexto): Promise<Response> {
  const ctx = await contextoAdmin(request);
  if (ctx instanceof Response) return ctx;
  try {
    const { id } = await params;
    await ctx.servicio.actualizarCategoria(id, categoriaInputSchema.parse(await leerJson(request)));
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
