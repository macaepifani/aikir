import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWK } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import {
  AccessError,
  verificarAccess,
  type AccessConfig,
} from "@/integrations/cloudflare/access-jwt";

const EQUIPO = "https://equipo-ficticio.cloudflareaccess.com";
const AUD = "aud-ficticio-123";
const config: AccessConfig = {
  teamDomain: EQUIPO,
  audience: AUD,
  adminEmails: ["Admin@Ejemplo.com"],
};

let privada: CryptoKey;
let claves: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const par = await generateKeyPair("RS256");
  privada = par.privateKey;
  const jwk: JWK = { ...(await exportJWK(par.publicKey)), alg: "RS256", kid: "k1", use: "sig" };
  claves = createLocalJWKSet({ keys: [jwk] });
});

async function firmar(
  datos: { email?: string; iss?: string; aud?: string; exp?: string; clave?: CryptoKey } = {},
) {
  return new SignJWT(
    datos.email === undefined ? { email: "admin@ejemplo.com" } : { email: datos.email },
  )
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(datos.iss ?? EQUIPO)
    .setAudience(datos.aud ?? AUD)
    .setIssuedAt()
    .setExpirationTime(datos.exp ?? "5m")
    .sign(datos.clave ?? privada);
}

const estado = async (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e: unknown) => (e instanceof AccessError ? e.status : -1),
  );

describe("verificarAccess", () => {
  it("acepta un token válido de un correo autorizado (sin distinguir mayúsculas)", async () => {
    const r = await verificarAccess(await firmar(), config, claves);
    expect(r.email).toBe("admin@ejemplo.com");
  });

  it("rechaza (401) un pedido sin token", async () => {
    expect(await estado(verificarAccess(null, config, claves))).toBe(401);
  });

  it("rechaza (401) tokens con audiencia, emisor o firma incorrectos o vencidos", async () => {
    const otraClave = (await generateKeyPair("RS256")).privateKey;
    expect(await estado(verificarAccess(await firmar({ aud: "otra" }), config, claves))).toBe(401);
    expect(
      await estado(
        verificarAccess(await firmar({ iss: "https://otro.cloudflareaccess.com" }), config, claves),
      ),
    ).toBe(401);
    expect(await estado(verificarAccess(await firmar({ clave: otraClave }), config, claves))).toBe(
      401,
    );
    expect(await estado(verificarAccess(await firmar({ exp: "-1m" }), config, claves))).toBe(401);
    expect(await estado(verificarAccess("basura.no.jwt", config, claves))).toBe(401);
  });

  it("rechaza (403) un correo válido en Access pero que no es administrador", async () => {
    expect(
      await estado(verificarAccess(await firmar({ email: "otra@ejemplo.com" }), config, claves)),
    ).toBe(403);
  });

  it("rechaza (403) un token sin correo", async () => {
    const sinEmail = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(EQUIPO)
      .setAudience(AUD)
      .setExpirationTime("5m")
      .sign(privada);
    expect(await estado(verificarAccess(sinEmail, config, claves))).toBe(403);
  });

  it("no autoriza a nadie si la lista de administradores está vacía", async () => {
    expect(
      await estado(verificarAccess(await firmar(), { ...config, adminEmails: [] }, claves)),
    ).toBe(403);
  });
});
