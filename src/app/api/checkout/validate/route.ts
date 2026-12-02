import { getEnv } from "@/config/env";
import { claveConAncho } from "@/domain/imagenes";
import { urlImagen } from "@/lib/images";
import { esOrigenPermitido } from "@/lib/origin";
import { getCheckoutService } from "@/services/catalog";
import { aplicarLimite } from "@/services/limite";
import { solicitudValidacionSchema } from "@/validation/checkout";

const CABECERAS = { "Cache-Control": "no-store" };

const responder = (cuerpo: unknown, status = 200) =>
  Response.json(cuerpo, { status, headers: CABECERAS });

/**
 * Recibe SOLO [{ variantId, cantidad }] y devuelve precios, disponibilidad y totales calculados
 * por el servidor. No recibe ni registra datos del comprador.
 */
export async function POST(request: Request): Promise<Response> {
  const excedido = await aplicarLimite(request, "checkout");
  if (excedido) return excedido;

  const env = getEnv();
  if (!esOrigenPermitido(request.headers, env.SITE_URL, new URL(request.url).host)) {
    return responder({ error: "Solicitud no permitida" }, 403);
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return responder({ error: "Solicitud inválida" }, 400);
  }
  const solicitud = solicitudValidacionSchema.safeParse(cuerpo);
  if (!solicitud.success) return responder({ error: "Solicitud inválida" }, 400);

  const servicio = getCheckoutService();
  if (!servicio) return responder({ error: "El catálogo no está disponible por ahora" }, 503);

  try {
    const r = await servicio.validar(solicitud.data.items);
    return responder({
      total: r.total,
      problemas: r.problemas,
      lineas: r.lineas.map(({ imagen, ...linea }) => ({
        ...linea,
        imagenUrl: urlImagen(imagen && claveConAncho(imagen, 400), env.PUBLIC_IMAGES_BASE_URL),
      })),
    });
  } catch (e) {
    console.error("[checkout] no se pudo validar el carrito", e instanceof Error ? e.message : e);
    return responder({ error: "No pudimos validar tu carrito. Intentá de nuevo." }, 503);
  }
}
