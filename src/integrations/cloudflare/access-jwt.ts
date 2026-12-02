import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface AccessConfig {
  /** Dominio del equipo de Zero Trust, ej. https://equipo.cloudflareaccess.com */
  teamDomain: string;
  /** AUD tag de la aplicación de Access */
  audience: string;
  adminEmails: string[];
}

export class AccessError extends Error {
  constructor(
    mensaje: string,
    readonly status: 401 | 403 = 401,
  ) {
    super(mensaje);
    this.name = "AccessError";
  }
}

const jwksPorEquipo = new Map<string, JWTVerifyGetKey>();

function jwks(origen: string): JWTVerifyGetKey {
  let k = jwksPorEquipo.get(origen);
  if (!k) {
    k = createRemoteJWKSet(new URL(`${origen}/cdn-cgi/access/certs`));
    jwksPorEquipo.set(origen, k);
  }
  return k;
}

/**
 * Valida el JWT que Cloudflare Access agrega en `Cf-Access-Jwt-Assertion`: firma, emisor y audiencia.
 * Además comprueba que el correo esté en la lista de administradores.
 * `obtenerClave` se puede inyectar en los tests.
 */
export async function verificarAccess(
  token: string | null,
  config: AccessConfig,
  obtenerClave?: JWTVerifyGetKey,
): Promise<{ email: string }> {
  if (!token) throw new AccessError("Falta el token de Access", 401);
  const origen = new URL(config.teamDomain).origin;

  let email: unknown;
  try {
    const { payload } = await jwtVerify(token, obtenerClave ?? jwks(origen), {
      issuer: origen,
      audience: config.audience,
    });
    email = payload["email"];
  } catch {
    throw new AccessError("Token de Access inválido", 401);
  }

  const normalizado = typeof email === "string" ? email.trim().toLowerCase() : "";
  const permitidos = config.adminEmails.map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!normalizado || !permitidos.includes(normalizado)) {
    throw new AccessError("Usuario no autorizado", 403);
  }
  return { email: normalizado };
}
