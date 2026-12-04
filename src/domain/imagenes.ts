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

/** Color con el que se rellena el fondo al quitarlo (blanco cálido de AIKIR, no blanco puro). */
export const COLOR_FONDO_SIN_FONDO = "#F7F6F2";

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
  /** Quita el fondo y lo reemplaza por el color de fondo de AIKIR (#F7F6F2). Opcional y siempre con comparación antes/después. */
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

const leerU32 = (b: Uint8Array, o: number) =>
  (b[o] ?? 0) | ((b[o + 1] ?? 0) << 8) | ((b[o + 2] ?? 0) << 16) | (((b[o + 3] ?? 0) << 24) >>> 0);

const escribirU32 = (b: Uint8Array, o: number, v: number) => {
  b[o] = v & 0xff;
  b[o + 1] = (v >>> 8) & 0xff;
  b[o + 2] = (v >>> 16) & 0xff;
  b[o + 3] = (v >>> 24) & 0xff;
};

/**
 * Quita los metadatos personales de un WebP: los bloques EXIF (ubicación GPS, marca y modelo de la
 * cámara, fecha) y XMP. Conserva la imagen y el perfil de color (ICCP). Es una operación sobre el
 * contenedor: NO recodifica los píxeles, así que la prenda queda idéntica.
 * Si el archivo no es un WebP válido lo devuelve sin cambios.
 */
export function quitarMetadatosWebp(entrada: ArrayBuffer): ArrayBuffer {
  const b = new Uint8Array(entrada);
  if (b.length < 20 || ascii(b, 0, 4) !== "RIFF" || ascii(b, 8, 12) !== "WEBP") return entrada;

  const partes: Uint8Array[] = [];
  let pos = 12;
  while (pos + 8 <= b.length) {
    const id = ascii(b, pos, pos + 4);
    const tam = leerU32(b, pos + 4);
    const total = 8 + tam + (tam % 2);
    if (pos + 8 + tam > b.length) return entrada; // archivo truncado
    if (id !== "EXIF" && id !== "XMP ") {
      const chunk = b.slice(pos, Math.min(pos + total, b.length));
      // Cabecera extendida: apaga los indicadores de EXIF (0x08) y XMP (0x04)
      if (id === "VP8X" && chunk.length > 8) chunk[8] = (chunk[8] ?? 0) & ~0x0c;
      partes.push(chunk);
    }
    pos += total;
  }

  const cuerpo = partes.reduce((s, p) => s + p.length, 0);
  const salida = new Uint8Array(12 + cuerpo);
  salida.set(b.slice(0, 12));
  escribirU32(salida, 4, 4 + cuerpo); // tamaño RIFF = "WEBP" + chunks
  let o = 12;
  for (const p of partes) {
    salida.set(p, o);
    o += p.length;
  }
  return salida.buffer;
}
