import {
  ANCHOS,
  MAX_BYTES_IMAGEN,
  TIPO_MIME_DE,
  claveConAncho,
  claveEsDelProducto,
  claveOriginal,
  clavePrevia,
  clavePublica,
  clavesDeVersiones,
  detectarFormato,
  esIdImagen,
  esIdProducto,
  type FormatoImagen,
  type ImageProcessingService,
  type ImageStorageService,
  type ObjetoAlmacenado,
  type TipoImagen,
  type VersionesProcesadas,
} from "@/domain/imagenes";
import type { ProductImage } from "@/domain/types";
import {
  NoEncontradoError,
  ValidacionNegocioError,
  type ProductAdminService,
} from "./product-admin-service";

export class ErrorDeProcesamiento extends Error {
  constructor(
    mensaje: string,
    readonly causa?: unknown,
  ) {
    super(mensaje);
    this.name = "ErrorDeProcesamiento";
  }
}

export interface ResultadoSubida {
  imagenId: string;
  formato: FormatoImagen;
  /** Ruta del original dentro del bucket privado (para mostrarlo en la comparación) */
  claveOriginal: string;
  /** El navegador puede mostrar el original (HEIC no se muestra en la mayoría) */
  originalVisible: boolean;
  quitarFondoDisponible: boolean;
}

const FORMATOS: FormatoImagen[] = ["jpeg", "png", "webp", "heic"];

/**
 * Carga de fotos del panel: valida, guarda el original intacto, genera las versiones (400/800/1200 px
 * en WebP) como vista previa privada y, recién al aprobar, las publica y registra la fila en la planilla.
 */
export class ImagenesAdminService {
  constructor(
    private readonly almacen: ImageStorageService,
    private readonly procesador: ImageProcessingService,
    private readonly admin: ProductAdminService,
  ) {}

  quitarFondoDisponible = () => this.procesador.isBackgroundRemovalEnabled();

  private validarIds(productoId: string, imagenId: string) {
    if (!esIdProducto(productoId) || !esIdImagen(imagenId)) {
      throw new ValidacionNegocioError("Identificador inválido");
    }
  }

  private async existeProducto(productoId: string) {
    const panel = await this.admin.leerPanel();
    if (!panel.productos.some((p) => p.id === productoId && !p.eliminado)) {
      throw new NoEncontradoError("Producto no encontrado");
    }
    return panel;
  }

  /**
   * Sube una foto. Idempotente: el mismo `imagenId` escribe las mismas claves, así que un reintento
   * no duplica archivos. No toca la planilla.
   */
  async subir(datos: {
    productoId: string;
    imagenId: string;
    bytes: ArrayBuffer;
  }): Promise<ResultadoSubida> {
    this.validarIds(datos.productoId, datos.imagenId);
    if (datos.bytes.byteLength === 0) throw new ValidacionNegocioError("El archivo está vacío");
    if (datos.bytes.byteLength > MAX_BYTES_IMAGEN) {
      throw new ValidacionNegocioError("La foto supera los 15 MB");
    }
    const formato = detectarFormato(new Uint8Array(datos.bytes, 0, 32));
    if (!formato) {
      throw new ValidacionNegocioError("Formato no permitido. Subí fotos JPEG, PNG, WebP o HEIC.");
    }
    await this.existeProducto(datos.productoId);

    const claveOrig = claveOriginal(datos.productoId, datos.imagenId, formato);
    await this.almacen.putOriginal(claveOrig, datos.bytes, TIPO_MIME_DE[formato]);

    let versiones: VersionesProcesadas;
    try {
      versiones = await this.procesador.optimizeImage(datos.bytes);
    } catch (e) {
      throw new ErrorDeProcesamiento(
        formato === "heic"
          ? "No se pudo procesar la foto HEIC. Probá subirla en JPEG."
          : "No se pudo procesar la foto. Probá con otra.",
        e,
      );
    }
    await this.guardarPrevias(datos.productoId, datos.imagenId, "optimizada", versiones);

    return {
      imagenId: datos.imagenId,
      formato,
      claveOriginal: claveOrig,
      originalVisible: formato !== "heic",
      quitarFondoDisponible: this.quitarFondoDisponible(),
    };
  }

  private async guardarPrevias(
    productoId: string,
    imagenId: string,
    tipo: TipoImagen,
    versiones: VersionesProcesadas,
  ) {
    await Promise.all(
      ANCHOS.map((a) =>
        this.almacen.putPrevia(clavePrevia(productoId, imagenId, tipo, a), versiones[a]),
      ),
    );
  }

  /** Busca el original (se guarda con la extensión de su formato real). */
  private async leerOriginal(productoId: string, imagenId: string): Promise<ArrayBuffer> {
    for (const f of FORMATOS) {
      const o = await this.almacen.getPrivado(claveOriginal(productoId, imagenId, f));
      if (o) return new Response(o.cuerpo).arrayBuffer();
    }
    throw new NoEncontradoError("No se encontró la foto original");
  }

  /** Genera la versión sin fondo para compararla con la optimizada. Nunca se aplica sola. */
  async quitarFondo(productoId: string, imagenId: string): Promise<void> {
    this.validarIds(productoId, imagenId);
    if (!this.procesador.isBackgroundRemovalEnabled()) {
      throw new ValidacionNegocioError("Quitar fondo requiere configuración");
    }
    const original = await this.leerOriginal(productoId, imagenId);
    let versiones: VersionesProcesadas;
    try {
      versiones = await this.procesador.removeBackground(original);
    } catch (e) {
      throw new ErrorDeProcesamiento("No se pudo quitar el fondo de esta foto.", e);
    }
    await this.guardarPrevias(productoId, imagenId, "sin_fondo", versiones);
  }

  /** Publica la versión elegida y registra la foto en la planilla. Idempotente. */
  async aprobar(datos: {
    productoId: string;
    imagenId: string;
    tipo: TipoImagen;
  }): Promise<ProductImage> {
    this.validarIds(datos.productoId, datos.imagenId);
    await this.existeProducto(datos.productoId);

    const publica = clavePublica(datos.productoId, datos.imagenId);
    for (const a of ANCHOS) {
      const previa = clavePrevia(datos.productoId, datos.imagenId, datos.tipo, a);
      const hay = await this.almacen.getPrivado(previa);
      if (!hay) throw new NoEncontradoError("No se encontró la vista previa de la foto");
      await hay.cuerpo.cancel();
      await this.almacen.publicar(previa, claveConAncho(publica, a));
    }

    let original = "";
    for (const f of FORMATOS) {
      const clave = claveOriginal(datos.productoId, datos.imagenId, f);
      const o = await this.almacen.getPrivado(clave);
      if (o) {
        await o.cuerpo.cancel();
        original = clave;
        break;
      }
    }
    return this.admin.registrarImagen({
      productoId: datos.productoId,
      imagenId: datos.imagenId,
      claveOriginal: original,
      clavePublica: publica,
      tipo: datos.tipo,
    });
  }

  /** Descarta una foto subida que todavía no se aprobó: borra el original y las vistas previas. */
  async descartar(productoId: string, imagenId: string): Promise<void> {
    this.validarIds(productoId, imagenId);
    const panel = await this.admin.leerPanel();
    if (panel.imagenes.some((i) => i.id === imagenId)) {
      throw new ValidacionNegocioError(
        "Esta foto ya fue aprobada. Quitala desde la lista de fotos.",
      );
    }
    await this.almacen.deletePrivado([
      ...FORMATOS.map((f) => claveOriginal(productoId, imagenId, f)),
      ...(["optimizada", "sin_fondo"] as const).flatMap((t) =>
        ANCHOS.map((a) => clavePrevia(productoId, imagenId, t, a)),
      ),
    ]);
  }

  async ordenar(productoId: string, ids: string[], principalId: string): Promise<void> {
    await this.admin.ordenarImagenes(productoId, ids, principalId);
  }

  /**
   * Quita una foto del producto: borra las versiones públicas y la fila. El ORIGINAL se conserva
   * en el bucket privado salvo que se pida borrarlo de forma explícita.
   */
  async quitar(productoId: string, imagenId: string, borrarOriginal: boolean): Promise<void> {
    this.validarIds(productoId, imagenId);
    const quitada = await this.admin.quitarImagenRegistro(productoId, imagenId);
    await this.almacen.deletePublico(clavesDeVersiones(quitada.clavePublica));
    await this.almacen.deletePrivado([
      ...(["optimizada", "sin_fondo"] as const).flatMap((t) =>
        ANCHOS.map((a) => clavePrevia(productoId, imagenId, t, a)),
      ),
      ...(borrarOriginal && quitada.claveOriginal ? [quitada.claveOriginal] : []),
    ]);
  }

  /** Entrega una vista previa u original privado para mostrarlo en el panel (solo de ese producto). */
  async leerPrivado(productoId: string, clave: string): Promise<ObjetoAlmacenado> {
    if (!esIdProducto(productoId) || !claveEsDelProducto(clave, productoId)) {
      throw new ValidacionNegocioError("Archivo inválido");
    }
    const o = await this.almacen.getPrivado(clave);
    if (!o) throw new NoEncontradoError("Archivo no encontrado");
    return o;
  }
}
