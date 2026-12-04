import type { SheetsClient } from "@/integrations/google/sheets-client";
import type { AdminStore, CambioFila, LecturaAdmin } from "../types";
import { construirSnapshot } from "./parse";
import { letra, rangoFila } from "./escritura";
import { ENCABEZADOS, type Pestana } from "./schema";

const PESTANAS: Pestana[] = ["Productos", "Variantes", "Imagenes", "Categorias"];

export class SheetsAdminStore implements AdminStore {
  constructor(private readonly cliente: Pick<SheetsClient, "batchGet" | "batchUpdate">) {}

  async leer(): Promise<LecturaAdmin> {
    const rangos = PESTANAS.map((p) => `${p}!A:Z`);
    const datos = await this.cliente.batchGet(rangos);
    const filas = Object.fromEntries(
      PESTANAS.map((p, i) => [p, datos[rangos[i] as string] ?? []]),
    ) as LecturaAdmin["filas"];
    await this.completarEncabezados(filas);
    const { snapshot } = construirSnapshot(filas);
    return { snapshot, filas };
  }

  /**
   * Si a la pestaña Categorias le falta la última columna (categoria_padre_id, que se agregó después),
   * se escribe su encabezado. Solo toca una celda vacía de la fila 1; si no hay permiso de edición
   * se sigue de largo y las subcategorías simplemente no se podrán crear hasta tenerlo.
   */
  private async completarEncabezados(filas: LecturaAdmin["filas"]) {
    const esperados = ENCABEZADOS.Categorias;
    const actual = filas.Categorias[0];
    if (!actual || actual.length !== esperados.length - 1) return;
    if (!actual.every((h, i) => String(h ?? "").trim() === esperados[i])) return;
    const nuevo = esperados[esperados.length - 1] as string;
    try {
      await this.cliente.batchUpdate([
        { range: `Categorias!${letra(esperados.length)}1`, values: [[nuevo]] },
      ]);
      filas.Categorias[0] = [...actual, nuevo];
    } catch (e) {
      console.error(
        "[sheets] no se pudo agregar el encabezado",
        nuevo,
        e instanceof Error ? e.message : e,
      );
    }
  }

  async escribir(cambios: CambioFila[]): Promise<void> {
    await this.cliente.batchUpdate(
      cambios.map((c) => ({ range: rangoFila(c.pestana, c.fila), values: [c.valores] })),
    );
  }
}
