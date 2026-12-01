import { exportPKCS8, generateKeyPair } from "jose";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { GoogleSheetsError, SheetsClient } from "@/integrations/google/sheets-client";

let privateKey = "";
beforeAll(async () => {
  const par = await generateKeyPair("RS256", { extractable: true });
  privateKey = await exportPKCS8(par.privateKey);
});

const cred = () => ({
  spreadsheetId: "PLANILLA_DE_PRUEBA",
  serviceAccountEmail: "prueba@proyecto-ficticio.iam.gserviceaccount.com",
  privateKey,
});
const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const token = () => json({ access_token: "tok", expires_in: 3600 });
const esToken = (u: string | URL | Request) => String(u).startsWith("https://oauth2");

describe("SheetsClient", () => {
  it("firma un JWT, pide el token y lee todos los rangos en una sola llamada", async () => {
    const llamadas: string[] = [];
    const fetcher = (async (url: string | URL | Request) => {
      llamadas.push(String(url));
      if (esToken(url)) return token();
      return json({ valueRanges: [{ range: "A", values: [["x"]] }, { range: "B" }] });
    }) as typeof fetch;
    const r = await new SheetsClient(cred(), fetcher).batchGet(["Productos!A:Z", "Variantes!A:Z"]);
    expect(r).toEqual({ "Productos!A:Z": [["x"]], "Variantes!A:Z": [] });
    expect(llamadas).toHaveLength(2);
    expect(llamadas[1]).toContain("valueRenderOption=UNFORMATTED_VALUE");
    expect(llamadas[1]).toContain("ranges=Productos");
  });

  it("reutiliza el token mientras no venza", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      esToken(url) ? token() : json({ valueRanges: [] }),
    );
    const c = new SheetsClient(cred(), fetcher as unknown as typeof fetch);
    await c.batchGet(["a"]);
    await c.batchGet(["a"]);
    const pedidosDeToken = fetcher.mock.calls.filter(([u]) => esToken(u));
    expect(pedidosDeToken).toHaveLength(1);
  });

  it("reintenta con backoff ante 429 y 5xx", async () => {
    let n = 0;
    const pausas: number[] = [];
    const fetcher = (async (url: string | URL | Request) => {
      if (esToken(url)) return token();
      n++;
      return n < 3
        ? json({}, n === 1 ? 429 : 503)
        : json({ valueRanges: [{ range: "a", values: [[1]] }] });
    }) as typeof fetch;
    const r = await new SheetsClient(cred(), fetcher, async (ms) => void pausas.push(ms)).batchGet([
      "a",
    ]);
    expect(r["a"]).toEqual([[1]]);
    expect(pausas).toEqual([500, 1000]);
  });

  it("no reintenta ante 403 y se rinde tras el máximo de reintentos", async () => {
    const f403 = (async (u: string | URL | Request) =>
      esToken(u) ? token() : json({}, 403)) as typeof fetch;
    await expect(
      new SheetsClient(cred(), f403, async () => {}).batchGet(["a"]),
    ).rejects.toMatchObject({ status: 403 });

    let n = 0;
    const f500 = (async (u: string | URL | Request) => {
      if (esToken(u)) return token();
      n++;
      return json({}, 500);
    }) as typeof fetch;
    await expect(
      new SheetsClient(cred(), f500, async () => {}).batchGet(["a"]),
    ).rejects.toBeInstanceOf(GoogleSheetsError);
    expect(n).toBe(4);
  });
});
