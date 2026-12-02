import { SignJWT, importPKCS8 } from "jose";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://sheets.googleapis.com/v4/spreadsheets";
const MAX_REINTENTOS = 3;

export interface CredencialesGoogle {
  spreadsheetId: string;
  serviceAccountEmail: string;
  /** Clave privada PEM. Acepta los saltos de línea escapados como \n. */
  privateKey: string;
}

export class GoogleSheetsError extends Error {
  constructor(
    mensaje: string,
    readonly status?: number,
  ) {
    super(mensaje);
    this.name = "GoogleSheetsError";
  }
}

type Fetcher = typeof fetch;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Cliente mínimo de la API REST de Sheets (sin `googleapis`, que depende de Node). */
export class SheetsClient {
  private token: { valor: string; expira: number } | null = null;

  constructor(
    private readonly cred: CredencialesGoogle,
    private readonly fetcher: Fetcher = fetch,
    private readonly pausa: (ms: number) => Promise<unknown> = esperar,
  ) {}

  /** Lee varios rangos con una sola llamada (cuenta como una sola solicitud de cuota). */
  async batchGet(
    rangos: string[],
  ): Promise<Record<string, (string | number | boolean | null)[][]>> {
    const params = new URLSearchParams({
      valueRenderOption: "UNFORMATTED_VALUE",
      majorDimension: "ROWS",
    });
    for (const r of rangos) params.append("ranges", r);
    const url = `${API}/${encodeURIComponent(this.cred.spreadsheetId)}/values:batchGet?${params}`;
    const res = await this.conReintentos(url);
    const json = (await res.json()) as {
      valueRanges?: { range: string; values?: (string | number | boolean | null)[][] }[];
    };
    const salida: Record<string, (string | number | boolean | null)[][]> = {};
    rangos.forEach((rango, i) => {
      salida[rango] = json.valueRanges?.[i]?.values ?? [];
    });
    return salida;
  }

  /**
   * Escribe varios rangos en UNA sola llamada (atómica). Siempre RAW: Sheets no interpreta fórmulas
   * ni convierte textos (nunca USER_ENTERED).
   */
  async batchUpdate(
    data: { range: string; values: (string | number | boolean | null)[][] }[],
  ): Promise<void> {
    if (data.length === 0) return;
    const url = `${API}/${encodeURIComponent(this.cred.spreadsheetId)}/values:batchUpdate`;
    await this.conReintentos(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ valueInputOption: "RAW", data }),
    });
  }

  private async conReintentos(url: string, init: RequestInit = {}): Promise<Response> {
    let ultimo: GoogleSheetsError | undefined;
    for (let intento = 0; intento <= MAX_REINTENTOS; intento++) {
      if (intento > 0) await this.pausa(2 ** (intento - 1) * 500);
      const res = await this.fetcher(url, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${await this.obtenerToken()}` },
      });
      if (res.ok) return res;
      if (res.status === 401) this.token = null;
      ultimo = new GoogleSheetsError(`Google Sheets respondió ${res.status}`, res.status);
      const reintentable = res.status === 429 || res.status >= 500 || res.status === 401;
      if (!reintentable) break;
    }
    throw ultimo ?? new GoogleSheetsError("Error desconocido de Google Sheets");
  }

  private async obtenerToken(): Promise<string> {
    const ahora = Math.floor(Date.now() / 1000);
    if (this.token && this.token.expira - 60 > ahora) return this.token.valor;

    const clave = await importPKCS8(this.cred.privateKey.replace(/\\n/g, "\n"), "RS256");
    const assertion = await new SignJWT({ scope: SCOPE })
      .setProtectedHeader({ alg: "RS256", typ: "JWT" })
      .setIssuer(this.cred.serviceAccountEmail)
      .setSubject(this.cred.serviceAccountEmail)
      .setAudience(TOKEN_URL)
      .setIssuedAt(ahora)
      .setExpirationTime(ahora + 3600)
      .sign(clave);

    const res = await this.fetcher(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    });
    if (!res.ok)
      throw new GoogleSheetsError(`No se pudo autenticar con Google (${res.status})`, res.status);
    const json = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { valor: json.access_token, expira: ahora + json.expires_in };
    return json.access_token;
  }
}
