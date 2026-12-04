import {
  ANCHOS,
  COLOR_FONDO_SIN_FONDO,
  type Ancho,
  type ImageProcessingService,
  quitarMetadatosWebp,
  type VersionesProcesadas,
} from "@/domain/imagenes";

export class ProcesamientoImagenError extends Error {
  constructor(
    mensaje: string,
    readonly codigo?: number,
  ) {
    super(mensaje);
    this.name = "ProcesamientoImagenError";
  }
}

type Transformable = Pick<ImagesBinding, "input">;

const CALIDAD_WEBP = 85;

/**
 * Procesamiento con el binding de Cloudflare Images.
 * - optimizeImage: solo tamaño, compresión y formato (WebP). Sin filtros de color ni retoques.
 *   Al recodificar se descartan los metadatos EXIF (incluida la ubicación GPS).
 * - removeBackground: `segment=foreground` y fondo #F7F6F2 (blanco cálido). Es opcional y siempre se compara con la original.
 */
export class CloudflareImageProcessing implements ImageProcessingService {
  constructor(
    private readonly images: Transformable,
    private readonly quitarFondoHabilitado: boolean,
  ) {}

  isBackgroundRemovalEnabled(): boolean {
    return this.quitarFondoHabilitado;
  }

  optimizeImage(original: ArrayBuffer): Promise<VersionesProcesadas> {
    return this.generar(original, false);
  }

  removeBackground(original: ArrayBuffer): Promise<VersionesProcesadas> {
    if (!this.quitarFondoHabilitado) {
      throw new ProcesamientoImagenError("Quitar fondo requiere configuración");
    }
    return this.generar(original, true);
  }

  private async generar(original: ArrayBuffer, sinFondo: boolean): Promise<VersionesProcesadas> {
    const versiones = await Promise.all(
      ANCHOS.map(async (ancho) => [ancho, await this.una(original, ancho, sinFondo)] as const),
    );
    return Object.fromEntries(versiones) as VersionesProcesadas;
  }

  private async una(original: ArrayBuffer, ancho: Ancho, sinFondo: boolean): Promise<ArrayBuffer> {
    try {
      let t = this.images.input(new Response(original).body as ReadableStream<Uint8Array>);
      if (sinFondo) t = t.transform({ segment: "foreground" });
      t = t.transform({ width: ancho, fit: "scale-down" });
      const r = await t.output({
        format: "image/webp",
        quality: CALIDAD_WEBP,
        ...(sinFondo ? { background: COLOR_FONDO_SIN_FONDO } : {}),
      });
      // Cloudflare Images conserva los metadatos de la foto original: se eliminan acá (GPS, cámara, fecha).
      return quitarMetadatosWebp(await new Response(r.image()).arrayBuffer());
    } catch (e) {
      const codigo = (e as { code?: number }).code;
      throw new ProcesamientoImagenError(
        e instanceof Error ? e.message : "No se pudo procesar la imagen",
        codigo,
      );
    }
  }
}
