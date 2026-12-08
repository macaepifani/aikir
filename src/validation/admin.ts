import { z } from "zod";

/**
 * Campos cortos (nombre, talle, color…): se rechaza el texto que empieza con = + - @ para evitar
 * inyección de fórmulas en Google Sheets (además de escribir siempre en modo RAW).
 */
const campoCorto = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, "Este campo es obligatorio")
    .max(max, `Máximo ${max} caracteres`)
    .refine((v) => !/^[=+\-@]/.test(v), "No puede empezar con = + - ni @");

/** Igual que campoCorto pero puede quedar vacío (talle y color son opcionales). */
const campoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .refine((v) => !/^[=+\-@]/.test(v), "No puede empezar con = + - ni @");

const entero = (min: number, max: number) => z.number().int().min(min).max(max);

const precio = entero(1, 100_000_000);
const hex = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Color inválido (#RRGGBB)")
  .nullable();

const camposProducto = {
  nombre: campoCorto(1, 120),
  descripcion: z.string().trim().max(2000),
  categoriaId: z.string().regex(/^cat_[A-Za-z0-9]+$/),
  /** Otras categorías donde también aparece el producto */
  categoriasExtraIds: z
    .array(z.string().regex(/^cat_[A-Za-z0-9]+$/))
    .max(10, "Máximo 10 categorías adicionales")
    .default([]),
  precio,
  precioOferta: precio.nullable(),
  destacado: z.boolean(),
  nuevo: z.boolean(),
  activo: z.boolean(),
};

const ofertaMenorQuePrecio = (p: { precio: number; precioOferta: number | null }) =>
  p.precioOferta === null || p.precioOferta < p.precio;
const mensajeOferta = {
  message: "El precio de oferta debe ser menor que el precio",
  path: ["precioOferta"],
};

export const varianteInputSchema = z.object({
  /** Vacío al crear; con valor al editar una variante existente */
  id: z
    .string()
    .regex(/^var_[A-Za-z0-9]+$/)
    .optional(),
  /** Para detectar ediciones concurrentes de una variante existente */
  expectedUpdatedAt: z.string().optional(),
  /** Opcional: vacío si el producto no tiene talles (ej. una mochila) */
  talle: campoOpcional(20),
  /** Opcional: vacío si el producto no tiene colores */
  color: campoOpcional(40),
  /** Opcional: null si no hay un tono único (ej. prenda estampada con varios colores) */
  codigoColor: hex,
  stock: entero(0, 99_999),
  activo: z.boolean(),
});

export const crearProductoSchema = z
  .object({ ...camposProducto, variantes: z.array(varianteInputSchema).max(50) })
  .refine(ofertaMenorQuePrecio, mensajeOferta);

export const actualizarProductoSchema = z
  .object({
    ...camposProducto,
    expectedUpdatedAt: z.string().min(1),
    /** Si se incluye, reemplaza/actualiza las variantes del producto */
    variantes: z.array(varianteInputSchema).max(50).optional(),
  })
  .refine(ofertaMenorQuePrecio, mensajeOferta);

export const cambioStockSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().regex(/^var_[A-Za-z0-9]+$/),
        stock: entero(0, 99_999),
        expectedUpdatedAt: z.string().min(1),
      }),
    )
    .min(1)
    .max(100),
});

export const categoriaInputSchema = z.object({
  nombre: campoCorto(1, 80),
  descripcion: z.string().trim().max(500),
  orden: entero(0, 9999),
  activo: z.boolean(),
});

/** Al crear, una categoría puede colgar de una principal (padreId); al editar el padre no se cambia. */
export const crearCategoriaSchema = categoriaInputSchema.extend({
  padreId: z
    .string()
    .regex(/^cat_[A-Za-z0-9]+$/)
    .nullable()
    .optional(),
});

export type CrearProductoInput = z.infer<typeof crearProductoSchema>;
export type ActualizarProductoInput = z.infer<typeof actualizarProductoSchema>;
export type VarianteInput = z.infer<typeof varianteInputSchema>;
export type CambioStockInput = z.infer<typeof cambioStockSchema>;
export type CategoriaInput = z.infer<typeof categoriaInputSchema>;
export type CrearCategoriaInput = z.infer<typeof crearCategoriaSchema>;
