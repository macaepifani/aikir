import { getEnv } from "@/config/env";
import { catalogKv } from "@/integrations/cloudflare/kv";
import { SheetsClient } from "@/integrations/google/sheets-client";
import { KvSnapshotStore } from "@/repositories/kv/kv-snapshot-store";
import { SheetsCatalogSource } from "@/repositories/sheets/sheets-catalog-source";
import { CatalogService } from "./catalog-service";
import { CheckoutService } from "./checkout-service";

let instancia: CatalogService | null | undefined;

/**
 * Raíz de composición del catálogo. Devuelve null si Google Sheets todavía no está configurado:
 * la tienda muestra un estado vacío y no datos inventados.
 */
export function getCatalogService(): CatalogService | null {
  if (instancia !== undefined) return instancia;
  const env = getEnv();
  if (
    !env.GOOGLE_SHEETS_SPREADSHEET_ID ||
    !env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
    !env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    instancia = null;
    return instancia;
  }
  const cliente = new SheetsClient({
    spreadsheetId: env.GOOGLE_SHEETS_SPREADSHEET_ID,
    serviceAccountEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    privateKey: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  });
  instancia = new CatalogService({
    source: new SheetsCatalogSource(cliente),
    store: new KvSnapshotStore(catalogKv()),
    ttlSegundos: env.CATALOG_CACHE_TTL_SECONDS,
  });
  return instancia;
}

export type ResultadoCatalogo<T> =
  { estado: "ok"; datos: T } | { estado: "sin-configurar" } | { estado: "error" };

/** Ejecuta una consulta al catálogo sin tirar la página si falta configuración o la fuente falla. */
export async function conCatalogo<T>(
  consulta: (catalogo: CatalogService) => Promise<T>,
): Promise<ResultadoCatalogo<T>> {
  const catalogo = getCatalogService();
  if (!catalogo) return { estado: "sin-configurar" };
  try {
    return { estado: "ok", datos: await consulta(catalogo) };
  } catch (e) {
    console.error("[catalogo] no disponible", e instanceof Error ? e.message : e);
    return { estado: "error" };
  }
}

let checkout: CheckoutService | null | undefined;

/** Servicio de validación del carrito; null si el catálogo todavía no está configurado. */
export function getCheckoutService(): CheckoutService | null {
  if (checkout !== undefined) return checkout;
  const catalogo = getCatalogService();
  checkout = catalogo ? new CheckoutService(catalogo) : null;
  return checkout;
}
