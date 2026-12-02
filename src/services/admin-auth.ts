import { getEnv } from "@/config/env";
import { AccessError, verificarAccess } from "@/integrations/cloudflare/access-jwt";

export type ResultadoAuth = { ok: true; email: string } | { ok: false; status: 401 | 403 | 503 };

/**
 * Autenticación del administrador. Se ejecuta en CADA operación protegida: no se confía en que
 * Access haya filtrado la ruta ni en ocultar botones. Si Access no está configurado se deniega
 * todo (nunca queda un panel abierto por omisión).
 */
export async function autenticarAdmin(headers: Headers): Promise<ResultadoAuth> {
  const { CF_ACCESS_TEAM_DOMAIN, CF_ACCESS_AUD, ADMIN_EMAILS } = getEnv();
  if (!CF_ACCESS_TEAM_DOMAIN || !CF_ACCESS_AUD || !ADMIN_EMAILS) return { ok: false, status: 503 };

  try {
    const { email } = await verificarAccess(headers.get("cf-access-jwt-assertion"), {
      teamDomain: CF_ACCESS_TEAM_DOMAIN,
      audience: CF_ACCESS_AUD,
      adminEmails: ADMIN_EMAILS.split(","),
    });
    return { ok: true, email };
  } catch (e) {
    if (e instanceof AccessError) return { ok: false, status: e.status };
    console.error("[admin] error verificando Access", e instanceof Error ? e.message : e);
    return { ok: false, status: 401 };
  }
}
