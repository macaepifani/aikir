import type { SheetsClient } from "@/integrations/google/sheets-client";
import type { CatalogSource } from "../types";
import { construirSnapshot } from "./parse";
import type { Pestana } from "./schema";

const PESTANAS: Pestana[] = ["Productos", "Variantes", "Imagenes", "Categorias"];

/** Lee las 4 pestañas con un solo batchGet y arma el snapshot validado. */
export class SheetsCatalogSource implements CatalogSource {
  constructor(private readonly cliente: Pick<SheetsClient, "batchGet">) {}

  async cargar() {
    const rangos = PESTANAS.map((p) => `${p}!A:Z`);
    const datos = await this.cliente.batchGet(rangos);
    const crudo = Object.fromEntries(
      PESTANAS.map((p, i) => [p, datos[rangos[i] as string]]),
    ) as Record<Pestana, Awaited<ReturnType<SheetsClient["batchGet"]>>[string]>;
    return construirSnapshot(crudo);
  }
}
