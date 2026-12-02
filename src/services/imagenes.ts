import { getEnv } from "@/config/env";
import { bindingsDeImagenes } from "@/integrations/cloudflare/bindings";
import { CloudflareImageProcessing } from "@/integrations/cloudflare/images";
import { R2ImageStorage } from "@/integrations/cloudflare/r2-storage";
import { crearAdminService } from "./admin";
import { ImagenesAdminService } from "./imagenes-admin-service";

/**
 * Raíz de composición de las fotos. `alRevalidar` regenera las páginas públicas.
 * Quitar el fondo solo se habilita con BG_REMOVAL_PROVIDER=cloudflare; con «none» el botón queda
 * deshabilitado con el texto «Requiere configuración».
 */
export function crearImagenesService(alRevalidar: () => void): ImagenesAdminService | null {
  const admin = crearAdminService(alRevalidar);
  if (!admin) return null;
  const b = bindingsDeImagenes();
  return new ImagenesAdminService(
    new R2ImageStorage(b.originales, b.publico),
    new CloudflareImageProcessing(b.images, getEnv().BG_REMOVAL_PROVIDER === "cloudflare"),
    admin,
  );
}

/** Estado de «quitar fondo» para la interfaz (no requiere crear el servicio completo). */
export const quitarFondoConfigurado = (): boolean => getEnv().BG_REMOVAL_PROVIDER === "cloudflare";
