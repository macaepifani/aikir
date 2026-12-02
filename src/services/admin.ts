import { getEnv } from "@/config/env";
import { SheetsClient } from "@/integrations/google/sheets-client";
import { SheetsAdminStore } from "@/repositories/sheets/sheets-admin-store";
import { getCatalogService } from "./catalog";
import { ProductAdminService } from "./product-admin-service";

/**
 * Servicio de administración. `alRevalidar` lo aporta la capa de la app (revalidatePath) para que
 * la tienda pública regenere sus páginas al guardar un cambio.
 * Devuelve null si Google Sheets todavía no está configurado.
 */
export function crearAdminService(alRevalidar: () => void): ProductAdminService | null {
  const env = getEnv();
  if (
    !env.GOOGLE_SHEETS_SPREADSHEET_ID ||
    !env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
    !env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  ) {
    return null;
  }
  const cliente = new SheetsClient({
    spreadsheetId: env.GOOGLE_SHEETS_SPREADSHEET_ID,
    serviceAccountEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    privateKey: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  });
  return new ProductAdminService({
    store: new SheetsAdminStore(cliente),
    alCambiar: async () => {
      // Regenera el snapshot de KV (si falla, vence solo por TTL) y las páginas en caché.
      await getCatalogService()
        ?.refrescar()
        .catch((e) =>
          console.error(
            "[admin] no se pudo regenerar el snapshot",
            e instanceof Error ? e.message : e,
          ),
        );
      alRevalidar();
    },
  });
}

/** Lee los datos actuales del panel directamente de la planilla; null si no está configurada. */
export async function leerPanelAdmin() {
  const servicio = crearAdminService(() => {});
  return servicio ? servicio.leerPanel() : null;
}
