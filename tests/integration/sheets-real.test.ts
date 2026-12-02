import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SheetsClient } from "@/integrations/google/sheets-client";
import { SheetsCatalogSource } from "@/repositories/sheets/sheets-catalog-source";

/**
 * Prueba contra la planilla REAL de Google. Se omite salvo que se definan:
 *   AIKIR_SA_JSON   ruta al JSON de la cuenta de servicio
 *   AIKIR_SHEET_ID  ID de la planilla
 * Solo lee; no escribe. No imprime la clave.
 */
const ruta = process.env.AIKIR_SA_JSON;
const planilla = process.env.AIKIR_SHEET_ID;

describe.skipIf(!ruta || !planilla)("Google Sheets real", () => {
  it("lee las 4 pestañas y arma el snapshot", async () => {
    const cred = JSON.parse(readFileSync(ruta as string, "utf8")) as {
      client_email: string;
      private_key: string;
    };
    const cliente = new SheetsClient({
      spreadsheetId: planilla as string,
      serviceAccountEmail: cred.client_email,
      privateKey: cred.private_key,
    });
    const { snapshot, incidencias } = await new SheetsCatalogSource(cliente).cargar();
    console.log(
      JSON.stringify({
        categorias: snapshot.categorias.length,
        productos: snapshot.productos.length,
        variantes: snapshot.variantes.length,
        imagenes: snapshot.imagenes.length,
        incidencias,
      }),
    );
    expect(snapshot.generadoEn).toBeTruthy();
  });
});
