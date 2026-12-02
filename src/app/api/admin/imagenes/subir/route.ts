import { MAX_BYTES_IMAGEN } from "@/domain/imagenes";
import { contextoImagenes, json, responderError } from "../../contexto";

/**
 * Recibe UNA foto como cuerpo binario (el navegador sube de a una). Valida tamaño y firma real del
 * archivo, guarda el original intacto y genera la vista previa. No escribe en la planilla.
 * El `imagenId` lo elige el navegador al seleccionar la foto: un reintento escribe las mismas claves.
 */
export async function POST(request: Request): Promise<Response> {
  const ctx = await contextoImagenes(request);
  if (ctx instanceof Response) return ctx;
  try {
    const largo = Number(request.headers.get("content-length") ?? 0);
    if (largo > MAX_BYTES_IMAGEN) return json({ error: "La foto supera los 15 MB" }, 413);

    const url = new URL(request.url);
    const productoId = url.searchParams.get("productoId") ?? "";
    const imagenId = url.searchParams.get("imagenId") ?? "";
    const bytes = await request.arrayBuffer();
    return json(await ctx.servicio.subir({ productoId, imagenId, bytes }));
  } catch (e) {
    return responderError(e);
  }
}
