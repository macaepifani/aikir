import { describe, expect, it } from "vitest";
import { parseEnv } from "@/config/env";

describe("parseEnv", () => {
  it("falla si falta SITE_URL", () => {
    expect(() => parseEnv({})).toThrow(/SITE_URL/);
  });
  it("aplica valores por defecto", () => {
    const env = parseEnv({ SITE_URL: "https://ejemplo.test" });
    expect(env.BG_REMOVAL_PROVIDER).toBe("none");
    expect(env.CATALOG_CACHE_TTL_SECONDS).toBe(300);
  });
  it("trata strings vacíos como ausentes", () => {
    expect(
      parseEnv({ SITE_URL: "https://ejemplo.test", WHATSAPP_NUMBER: "" }).WHATSAPP_NUMBER,
    ).toBeUndefined();
  });
  it("rechaza un WhatsApp con formato inválido", () => {
    expect(() =>
      parseEnv({ SITE_URL: "https://ejemplo.test", WHATSAPP_NUMBER: "+54 261" }),
    ).toThrow(/WHATSAPP_NUMBER/);
  });
});

describe("parseEnv: secretos pegados con saltos de línea", () => {
  it("recorta espacios y saltos de línea antes de validar", () => {
    const env = parseEnv({
      SITE_URL: "https://ejemplo.test\n",
      GOOGLE_SERVICE_ACCOUNT_EMAIL: "cuenta@proyecto-ficticio.iam.gserviceaccount.com\r\n",
    });
    expect(env.GOOGLE_SERVICE_ACCOUNT_EMAIL).toBe(
      "cuenta@proyecto-ficticio.iam.gserviceaccount.com",
    );
  });
});
