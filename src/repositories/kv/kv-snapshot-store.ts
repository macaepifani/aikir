import type { CatalogSnapshot } from "@/domain/types";
import type { SnapshotStore } from "../types";

const CLAVE = "catalog:snapshot:v1";

/**
 * Guarda el snapshot en Workers KV. No se usa expirationTtl: el snapshot vencido se conserva
 * para poder servirlo si Google Sheets falla. La frescura se decide con `generadoEn`.
 */
export class KvSnapshotStore implements SnapshotStore {
  constructor(private readonly kv: Pick<KVNamespace, "get" | "put">) {}

  async leer(): Promise<CatalogSnapshot | null> {
    return this.kv.get<CatalogSnapshot>(CLAVE, "json");
  }

  async guardar(snapshot: CatalogSnapshot): Promise<void> {
    await this.kv.put(CLAVE, JSON.stringify(snapshot));
  }
}
