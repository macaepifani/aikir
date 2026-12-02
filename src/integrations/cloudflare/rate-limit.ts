import { env } from "cloudflare:workers";

export type Limitador = "checkout" | "admin";

/**
 * Cuenta la solicitud contra el límite del binding de Cloudflare. Devuelve false si se superó.
 * Si el binding no está disponible (por ejemplo en desarrollo) se permite el paso: el límite es una
 * defensa adicional y no debe tumbar el sitio.
 */
export async function dentroDelLimite(limitador: Limitador, clave: string): Promise<boolean> {
  const binding = limitador === "checkout" ? env.RATE_CHECKOUT : env.RATE_ADMIN;
  if (!binding) return true;
  try {
    return (await binding.limit({ key: clave })).success;
  } catch (e) {
    console.error("[limite] no se pudo consultar el límite", e instanceof Error ? e.message : e);
    return true;
  }
}
