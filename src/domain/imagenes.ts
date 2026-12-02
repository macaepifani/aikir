/**
 * Reglas puras de imágenes: formatos permitidos, verificación de la firma real del archivo y
 * convención de nombres. Las columnas url_* de la planilla guardan la RUTA dentro de R2 (decisión D4).
 */

export const MAX_BYTES_IMAGEN = 15 * 1024 * 1024;
export const TIPOS_MIME_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
/** Anchos de las versiones que se generan para la tienda */
export const ANCHOS = [400, 800, 1200] as const;
export type Ancho = (typeof ANCHOS)[number];

export type FormatoImagen = "jpeg" | "png" | "webp" | "heic";
export type TipoImagen = "optimizada" | "sin_fondo";

const ascii = (b: Uint8Array, desde: number, hasta: number) =>
  String.fromCharCode(...b.slice(desde, hasta));

const MARCAS_HEIC = [
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
  "mif1",
  "msf1",
];

/**
 * Detecta el formato por los primeros bytes del archivo (no por la extensión ni el tipo declarado).
 * Devuelve null si no es JPEG, PNG, WebP ni HEIC: así no se aceptan archivos ejecutables ni disfrazados.
 */
export function detectarFormato(bytes: Uint8Array): FormatoImagen | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (
    bytes[0] === 0x89 &&
    ascii(bytes, 1, 4) === "PNG" &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "webp";
  if (ascii(bytes, 4, 8) === "ftyp" && MARCAS_HEIC.includes(ascii(bytes, 8, 12))) return "heic";
  return null;
}

export const extensionDe = (f: FormatoImagen): string => (f === "jpeg" ? "jpg" : f);

export const TIPO_MIME_DE: Record<FormatoImagen, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
};

/** IDs que llegan del navegador: prefijo y letras o números, nada que permita salir de la carpeta. */
export const esIdProducto = (s: string) => /^prd_[A-Za-z0-9]{1,40}$/.test(s);
export const esIdImagen = (s: string) => /^img_[A-Za-z0-9]{1,40}$/.test(s);

/** Original intacto (bucket privado). */
export const claveOriginal = (productoId: string, imagenId: string, f: FormatoImagen) =>
  `${productoId}/${imagenId}.${extensionDe(f)}`;

/** Versión de vista previa (bucket privado), todavía sin aprobar. */
export const clavePrevia = (productoId: string, imagenId: string, tipo: TipoImagen, ancho: Ancho) =>
  `previas/${productoId}/${imagenId}-${tipo}-${ancho}.webp`;

/** Ruta pública de la versión más grande; es lo que se guarda en la planilla. */
export const clavePublica = (productoId: string, imagenId: string) =>
  `${productoId}/${imagenId}.webp`;

/** «a/b.webp» + 400 → «a/b-400.webp». La de 1200 px es la propia clave pública. */
export function claveConAncho(clave: string, ancho: Ancho): string {
  return ancho === 1200 ? clave : clave.replace(/\.webp$/, `-${ancho}.webp`);
}

/** Todas las claves públicas de una foto (400, 800 y 1200). */
export const clavesDeVersiones = (clave: string): string[] =>
  ANCHOS.map((a) => claveConAncho(clave, a));

/** srcset responsive para la tienda. */
export function srcSet(clave: string, baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  return ANCHOS.map((a) => `${base}/${claveConAncho(clave, a)} ${a}w`).join(", ");
}

/** Ruta de una versión previa a partir de lo que pide el navegador (validada, sin recorrer carpetas). */
export const claveEsDelProducto = (clave: string, productoId: string): boolean =>
  new RegExp(`^(previas/)?${productoId}/[A-Za-z0-9_.-]+\\.(webp|jpg|png|heic)$`).test(clave) &&
  !clave.includes("..");

export type VersionesProcesadas = Record<Ancho, ArrayBuffer>;

/** Procesamiento de imágenes (Cloudflare Images hoy; otro proveedor mañana sin tocar el resto). */
export interface ImageProcessingService {
  /** Solo cambia tamaño, compresión y formato: sin filtros ni retoques. Elimina EXIF/GPS. */
  optimizeImage(original: ArrayBuffer): Promise<VersionesProcesadas>;
  /** Quita el fondo y lo reemplaza por blanco. Opcional y siempre con comparación antes/después. */
  removeBackground(original: ArrayBuffer): Promise<VersionesProcesadas>;
  isBackgroundRemovalEnabled(): boolean;
}

export interface ObjetoAlmacenado {
  cuerpo: ReadableStream<Uint8Array>;
  tipoContenido: string;
}

/** Almacenamiento de fotos (R2 hoy). Los originales y las vistas previas son privados. */
export interface ImageStorageService {
  putOriginal(clave: string, bytes: ArrayBuffer, tipoContenido: string): Promise<void>;
  putPrevia(clave: string, bytes: ArrayBuffer): Promise<void>;
  getPrivado(clave: string): Promise<ObjetoAlmacenado | null>;
  /** Copia una vista previa aprobada al bucket público. */
  publicar(clavePrevia: string, clavePublica: string): Promise<void>;
  deletePrivado(claves: string[]): Promise<void>;
  deletePublico(claves: string[]): Promise<void>;
}
