import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { getEnv } from "@/config/env";
import { esOrigenPermitido } from "@/lib/origin";
import { autenticarAdmin } from "@/services/admin-auth";
import { aplicarLimite } from "@/services/limite";
import { crearAdminService } from "@/services/admin";
import { crearImagenesService } from "@/services/imagenes";
import { ErrorDeProcesamiento, type ImagenesAdminService } from "@/services/imagenes-admin-service";
import {
  ConflictoError,
  NoEncontradoError,
  ValidacionNegocioError,
  type ProductAdminService,
} from "@/services/product-admin-service";

const CABECERAS = { "Cache-Control": "no-store" };

export const json = (cuerpo: unknown, status = 200) =>
  Response.json(cuerpo, { status, headers: CABECERAS });

/** Regenera las páginas públicas que dependen del catálogo. */
export const revalidarTienda = () => revalidatePath("/", "layout");

/**
 * Puerta de entrada de TODO endpoint de administración: verifica el origen (en operaciones que
 * modifican) y la identidad con Cloudflare Access en cada llamada. Devuelve el servicio o una respuesta de error.
 */
async function verificar(request: Request): Promise<{ email: string } | Response> {
  const excedido = await aplicarLimite(request, "admin");
  if (excedido) return excedido;
  if (request.method !== "GET") {
    const env = getEnv();
    if (!esOrigenPermitido(request.headers, env.SITE_URL, new URL(request.url).host)) {
      return json({ error: "Solicitud no permitida" }, 403);
    }
  }
  const auth = await autenticarAdmin(request.headers);
  if (!auth.ok) {
    return json(
      { error: auth.status === 503 ? "Administración no disponible" : "No autorizado" },
      auth.status,
    );
  }
  return { email: auth.email };
}

export async function contextoAdmin(
  request: Request,
): Promise<{ servicio: ProductAdminService; email: string } | Response> {
  const v = await verificar(request);
  if (v instanceof Response) return v;
  const servicio = crearAdminService(revalidarTienda);
  if (!servicio) return json({ error: "El catálogo no está configurado" }, 503);
  return { servicio, email: v.email };
}

/** Igual que contextoAdmin, pero entrega el servicio de fotos. */
export async function contextoImagenes(
  request: Request,
): Promise<{ servicio: ImagenesAdminService; email: string } | Response> {
  const v = await verificar(request);
  if (v instanceof Response) return v;
  const servicio = crearImagenesService(revalidarTienda);
  if (!servicio) return json({ error: "El catálogo no está configurado" }, 503);
  return { servicio, email: v.email };
}

/** Traduce errores a respuestas con mensajes claros y sin detalles internos. */
export function responderError(e: unknown): Response {
  if (e instanceof ZodError) {
    return json(
      {
        error: "Revisá los datos ingresados",
        campos: e.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message })),
      },
      400,
    );
  }
  if (e instanceof ConflictoError) return json({ error: e.message, conflicto: true }, 409);
  if (e instanceof ErrorDeProcesamiento) {
    console.error(
      "[admin] procesamiento de imagen",
      e.causa instanceof Error ? e.causa.message : e.causa,
    );
    return json({ error: e.message }, 422);
  }
  if (e instanceof NoEncontradoError) return json({ error: e.message }, 404);
  if (e instanceof ValidacionNegocioError) return json({ error: e.message, campo: e.campo }, 422);
  if (e instanceof Error && e.name === "GoogleSheetsError") {
    console.error("[admin] Google Sheets", e.message);
    return json({ error: "No se pudo guardar, reintentá" }, 502);
  }
  console.error("[admin] error inesperado", e instanceof Error ? e.message : e);
  return json({ error: "Ocurrió un error. Reintentá en unos minutos." }, 500);
}

export async function leerJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ZodError([{ code: "custom", path: [], message: "Cuerpo inválido" }]);
  }
}
