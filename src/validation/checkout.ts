import { z } from "zod";
import { requiereDireccion } from "@/domain/entrega";

// Zod intenta compilar los esquemas con «new Function»; nuestra política de seguridad (CSP) no permite
// eval y Workers tampoco. Se desactiva esa optimización para no generar violaciones en el navegador.
z.config({ jitless: true });

/** Lo único que el navegador envía al servidor: variante y cantidad. Sin precios ni datos personales. */
export const solicitudValidacionSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().regex(/^var_[A-Za-z0-9]{1,40}$/),
        cantidad: z.number().int().min(1).max(99),
      }),
    )
    .min(1)
    .max(50),
});

export type SolicitudValidacion = z.infer<typeof solicitudValidacionSchema>;

const soloDigitos = (s: string) => s.replace(/\D/g, "");

/** Esquema del formulario del comprador (se valida solo en el navegador). */
export function crearCompradorSchema(modalidades: string[]) {
  return z
    .object({
      nombreApellido: z.string().trim().min(3, "Ingresá tu nombre y apellido").max(80),
      telefono: z
        .string()
        .trim()
        .max(25)
        .refine(
          (t) =>
            /^[\d\s()+-]+$/.test(t) && soloDigitos(t).length >= 8 && soloDigitos(t).length <= 15,
          {
            message: "Ingresá un teléfono válido",
          },
        ),
      localidad: z.string().trim().min(2, "Ingresá tu localidad").max(80),
      modalidad: z
        .string()
        .refine((m) => modalidades.includes(m), { message: "Elegí una modalidad" }),
      direccion: z.string().trim().max(120).optional(),
    })
    .superRefine((d, ctx) => {
      if (modalidades.includes(d.modalidad) && requiereDireccion(d.modalidad) && !d.direccion) {
        ctx.addIssue({ code: "custom", path: ["direccion"], message: "Ingresá tu dirección" });
      }
    });
}
