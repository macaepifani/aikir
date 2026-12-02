import type { SheetsClient } from "@/integrations/google/sheets-client";
import type { AdminStore, CambioFila, LecturaAdmin } from "../types";
import { construirSnapshot } from "./parse";
import { rangoFila } from "./escritura";
import type { Pestana } from "./schema";

const PESTANAS: Pestana[] = ["Productos", "Variantes", "Imagenes", "Categorias"];

export class SheetsAdminStore implements AdminStore {
  constructor(private readonly cliente: Pick<SheetsClient, "batchGet" | "batchUpdate">) {}

  async leer(): Promise<LecturaAdmin> {
    const rangos = PESTANAS.map((p) => `${p}!A:Z`);
    const datos = await this.cliente.batchGet(rangos);
    const filas = Object.fromEntries(
      PESTANAS.map((p, i) => [p, datos[rangos[i] as string] ?? []]),
    ) as LecturaAdmin["filas"];
    const { snapshot } = construirSnapshot(filas);
    return { snapshot, filas };
  }

  async escribir(cambios: CambioFila[]): Promise<void> {
    await this.cliente.batchUpdate(
      cambios.map((c) => ({ range: rangoFila(c.pestana, c.fila), values: [c.valores] })),
    );
  }
}
