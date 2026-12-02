import { construirSnapshot, type Celda } from "@/repositories/sheets/parse";
import type { AdminStore, CambioFila, LecturaAdmin } from "@/repositories/types";
import { planillaDePrueba } from "./fixtures";

/**
 * Simula Google Sheets en memoria: guarda filas crudas, las escribe en la fila indicada y vuelve a
 * leerlas con el mismo parser que usa la tienda. Así se prueba el ciclo completo escribir → leer.
 */
export class FakeAdminStore implements AdminStore {
  filas: LecturaAdmin["filas"];
  escrituras: CambioFila[][] = [];

  constructor() {
    const p = planillaDePrueba();
    this.filas = {
      Productos: p.Productos,
      Variantes: p.Variantes,
      Imagenes: p.Imagenes,
      Categorias: p.Categorias,
    };
  }

  async leer(): Promise<LecturaAdmin> {
    const copia = structuredClone(this.filas);
    return { snapshot: construirSnapshot(copia).snapshot, filas: copia };
  }

  async escribir(cambios: CambioFila[]): Promise<void> {
    this.escrituras.push(cambios);
    for (const c of cambios) {
      const tabla = this.filas[c.pestana] as Celda[][];
      while (tabla.length < c.fila - 1) tabla.push([]);
      tabla[c.fila - 1] = [...c.valores];
    }
  }
}
