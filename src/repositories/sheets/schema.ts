import { z } from "zod";
import type { Category, Product, ProductImage, ProductVariant } from "@/domain/types";

/** Encabezados exactos de la fila 1 de cada pestaña. */
export const ENCABEZADOS = {
  Productos: [
    "id",
    "nombre",
    "slug",
    "descripcion",
    "categoria_id",
    "precio",
    "precio_oferta",
    "destacado",
    "nuevo",
    "activo",
    "eliminado",
    "fecha_creacion",
    "fecha_actualizacion",
    "categorias_extra",
  ],
  Variantes: [
    "id",
    "producto_id",
    "talle",
    "color",
    "codigo_color",
    "stock",
    "activo",
    "fecha_actualizacion",
  ],
  Imagenes: [
    "id",
    "producto_id",
    "url_original",
    "url_procesada",
    "url_publica",
    "orden",
    "es_principal",
    "tipo",
    "fecha_carga",
  ],
  Categorias: [
    "id",
    "nombre",
    "slug",
    "descripcion",
    "imagen",
    "orden",
    "activo",
    "categoria_padre_id",
  ],
} as const;

/**
 * Cantidad de columnas del final que pueden faltar en la planilla (se agregaron después).
 * Así una planilla anterior sigue funcionando; el panel agrega el encabezado la primera vez que hace falta.
 */
export const COLUMNAS_OPCIONALES: Partial<Record<keyof typeof ENCABEZADOS, number>> = {
  Categorias: 1,
  Productos: 1,
};

export type Pestana = keyof typeof ENCABEZADOS;

/** Con valueRenderOption=UNFORMATTED_VALUE Sheets devuelve booleanos y números nativos; se aceptan también textos. */
const bool = z.preprocess((v) => {
  if (typeof v === "string") {
    const t = v.trim().toUpperCase();
    if (t === "TRUE") return true;
    if (t === "FALSE" || t === "") return false;
  }
  return v;
}, z.boolean());

const entero = (min: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v),
    z.number().int().min(min),
  );

const vacioANull = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (v === "" || v === undefined ? null : v), s.nullable());

const texto = z.preprocess((v) => (v === undefined || v === null ? "" : String(v)), z.string());
const id = (prefijo: string) => z.string().regex(new RegExp(`^${prefijo}_[A-Za-z0-9]+$`));
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const fecha = z.string().min(1);

const productoFila = z
  .object({
    id: id("prd"),
    nombre: texto.pipe(z.string().min(1).max(120)),
    slug,
    descripcion: texto.pipe(z.string().max(2000)),
    categoria_id: id("cat"),
    precio: entero(1),
    precio_oferta: vacioANull(entero(1)),
    destacado: bool,
    nuevo: bool,
    activo: bool,
    eliminado: bool,
    fecha_creacion: fecha,
    fecha_actualizacion: fecha,
    /** ids de categorías adicionales separados por coma; puede quedar vacío */
    categorias_extra: texto,
  })
  .refine((p) => p.precio_oferta === null || p.precio_oferta < p.precio, {
    message: "precio_oferta debe ser menor que precio",
    path: ["precio_oferta"],
  });

const varianteFila = z.object({
  id: id("var"),
  producto_id: id("prd"),
  // Opcionales: una mochila no tiene talle y una prenda estampada puede no tener un único tono
  talle: texto.pipe(z.string().max(20)),
  color: texto.pipe(z.string().max(40)),
  codigo_color: vacioANull(z.string().regex(/^#[0-9A-Fa-f]{6}$/)),
  stock: entero(0),
  activo: bool,
  fecha_actualizacion: fecha,
});

const imagenFila = z.object({
  id: id("img"),
  producto_id: id("prd"),
  url_original: texto,
  url_procesada: texto,
  url_publica: texto.pipe(z.string().min(1)),
  orden: entero(1),
  es_principal: bool,
  tipo: z.enum(["optimizada", "sin_fondo"]),
  fecha_carga: fecha,
});

const categoriaFila = z.object({
  id: id("cat"),
  nombre: texto.pipe(z.string().min(1).max(80)),
  slug,
  descripcion: texto,
  imagen: vacioANull(z.string().min(1)),
  orden: entero(0),
  activo: bool,
  /** Vacío = categoría principal (Mujer, Hombre…); con valor = subcategoría de esa principal */
  categoria_padre_id: vacioANull(id("cat")),
});

export const mappers = {
  Productos: (raw: unknown): Product => {
    const r = productoFila.parse(raw);
    return {
      id: r.id,
      nombre: r.nombre,
      slug: r.slug,
      descripcion: r.descripcion,
      categoriaId: r.categoria_id,
      categoriasExtraIds: [
        ...new Set(
          r.categorias_extra
            .split(",")
            .map((x) => x.trim())
            .filter((x) => x !== "" && x !== r.categoria_id),
        ),
      ],
      precio: r.precio,
      precioOferta: r.precio_oferta,
      destacado: r.destacado,
      nuevo: r.nuevo,
      activo: r.activo,
      eliminado: r.eliminado,
      fechaCreacion: r.fecha_creacion,
      fechaActualizacion: r.fecha_actualizacion,
    };
  },
  Variantes: (raw: unknown): ProductVariant => {
    const r = varianteFila.parse(raw);
    return {
      id: r.id,
      productoId: r.producto_id,
      talle: r.talle,
      color: r.color,
      codigoColor: r.codigo_color,
      stock: r.stock,
      activo: r.activo,
      fechaActualizacion: r.fecha_actualizacion,
    };
  },
  Imagenes: (raw: unknown): ProductImage => {
    const r = imagenFila.parse(raw);
    return {
      id: r.id,
      productoId: r.producto_id,
      claveOriginal: r.url_original,
      claveProcesada: r.url_procesada,
      clavePublica: r.url_publica,
      orden: r.orden,
      esPrincipal: r.es_principal,
      tipo: r.tipo,
      fechaCarga: r.fecha_carga,
    };
  },
  Categorias: (raw: unknown): Category => {
    const r = categoriaFila.parse(raw);
    return {
      id: r.id,
      nombre: r.nombre,
      slug: r.slug,
      descripcion: r.descripcion,
      imagen: r.imagen,
      orden: r.orden,
      activo: r.activo,
      padreId: r.categoria_padre_id,
    };
  },
};
