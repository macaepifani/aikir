import { cambioStockSchema } from "@/validation/admin";
import { contextoAdmin, json, leerJson, responderError } from "../contexto";

export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoAdmin(request);
  if (ctx instanceof Response) return ctx;
  try {
    await ctx.servicio.actualizarStock(cambioStockSchema.parse(await leerJson(request)));
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
