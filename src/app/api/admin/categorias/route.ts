import { categoriaInputSchema } from "@/validation/admin";
import { contextoAdmin, json, leerJson, responderError } from "../contexto";

export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoAdmin(request);
  if (ctx instanceof Response) return ctx;
  try {
    const entrada = categoriaInputSchema.parse(await leerJson(request));
    return json(await ctx.servicio.crearCategoria(entrada), 201);
  } catch (e) {
    return responderError(e);
  }
}
