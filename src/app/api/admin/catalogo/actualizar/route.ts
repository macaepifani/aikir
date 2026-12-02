import { getCatalogService } from "@/services/catalog";
import { contextoAdmin, json, responderError, revalidarTienda } from "../../contexto";

/** Botón «Actualizar catálogo»: vuelve a leer la planilla (por si se editó a mano) y regenera la tienda. */
export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoAdmin(request);
  if (ctx instanceof Response) return ctx;
  try {
    await getCatalogService()?.refrescar();
    revalidarTienda();
    return json({ ok: true });
  } catch (e) {
    return responderError(e);
  }
}
