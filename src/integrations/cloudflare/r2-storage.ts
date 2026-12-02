import { type ImageStorageService, type ObjetoAlmacenado } from "@/domain/imagenes";

/** Subconjunto del bucket de R2 que se usa (facilita los tests). */
type Bucket = Pick<R2Bucket, "get" | "put" | "delete">;

const CACHE_INMUTABLE = "public, max-age=31536000, immutable";

/**
 * Almacenamiento en R2 con dos buckets:
 * - originales (PRIVADO): fotos intactas y vistas previas sin aprobar. Nunca se exponen directamente.
 * - público: solo las versiones aprobadas para la tienda.
 */
export class R2ImageStorage implements ImageStorageService {
  constructor(
    private readonly originales: Bucket,
    private readonly publico: Bucket,
  ) {}

  async putOriginal(clave: string, bytes: ArrayBuffer, tipoContenido: string): Promise<void> {
    await this.originales.put(clave, bytes, { httpMetadata: { contentType: tipoContenido } });
  }

  async putPrevia(clave: string, bytes: ArrayBuffer): Promise<void> {
    await this.originales.put(clave, bytes, { httpMetadata: { contentType: "image/webp" } });
  }

  async getPrivado(clave: string): Promise<ObjetoAlmacenado | null> {
    const o = await this.originales.get(clave);
    if (!o) return null;
    return {
      cuerpo: o.body as ReadableStream<Uint8Array>,
      tipoContenido: o.httpMetadata?.contentType ?? "application/octet-stream",
    };
  }

  async publicar(clavePrevia: string, clavePublica: string): Promise<void> {
    const o = await this.originales.get(clavePrevia);
    if (!o) throw new Error(`No existe la vista previa ${clavePrevia}`);
    const bytes = await o.arrayBuffer();
    await this.publico.put(clavePublica, bytes, {
      httpMetadata: { contentType: "image/webp", cacheControl: CACHE_INMUTABLE },
    });
  }

  async deletePrivado(claves: string[]): Promise<void> {
    await Promise.all(claves.map((c) => this.originales.delete(c)));
  }

  async deletePublico(claves: string[]): Promise<void> {
    await Promise.all(claves.map((c) => this.publico.delete(c)));
  }
}
