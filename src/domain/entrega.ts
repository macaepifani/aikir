/**
 * Modalidades de entrega. Vienen de la variable DELIVERY_OPTIONS, separadas por «;»
 * (ej. «Envío a domicilio;Retiro;Envíos a todo el país»). No hay costo de envío en la tienda:
 * la entrega se coordina por WhatsApp.
 */
export function parsearModalidades(valor: string | undefined): string[] {
  if (!valor) return [];
  return [
    ...new Set(
      valor
        .split(";")
        .map((m) => m.trim())
        .filter(Boolean),
    ),
  ];
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Todas las modalidades piden dirección salvo el retiro. */
export const requiereDireccion = (modalidad: string): boolean =>
  !sinTildes(modalidad).includes("retiro");
