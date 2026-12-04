import type { LineaPedido } from "./checkout";
import { formatearPrecio } from "@/lib/money";

/** Datos del comprador. Viven solo en el navegador: nunca se envían al servidor. */
export interface DatosComprador {
  nombreApellido: string;
  telefono: string;
  localidad: string;
  modalidad: string;
  direccion?: string;
}

/** Quita saltos de línea, caracteres de control y los símbolos que WhatsApp usa para dar formato. */
export function limpiarTexto(valor: string): string {
  const sinControles = [...valor]
    .map((c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? " " : c))
    .join("");
  return sinControles
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Mensaje del pedido. Función pura: no depende de nada del entorno. */
export function construirMensajePedido(comprador: DatosComprador, lineas: LineaPedido[]): string {
  const total = lineas.reduce((s, l) => s + l.subtotal, 0);
  const direccion = comprador.direccion ? limpiarTexto(comprador.direccion) : "";

  const datos = [
    `*Nombre:* ${limpiarTexto(comprador.nombreApellido)}`,
    `*Teléfono:* ${limpiarTexto(comprador.telefono)}`,
    `*Localidad:* ${limpiarTexto(comprador.localidad)}`,
    `*Modalidad:* ${limpiarTexto(comprador.modalidad)}`,
    ...(direccion ? [`*Dirección:* ${direccion}`] : []),
  ];

  const productos = lineas.map((l, i) => {
    // Solo se nombra lo que el producto tiene: una mochila no lleva «Talle», una prenda lisa no lleva «Color»
    const color = limpiarTexto(l.color);
    const talle = limpiarTexto(l.talle);
    const detalle = [color ? `Color: ${color}` : "", talle ? `Talle: ${talle}` : ""]
      .filter(Boolean)
      .join(" · ");
    return [
      `${i + 1}. ${limpiarTexto(l.nombre)}`,
      ...(detalle ? [`   ${detalle}`] : []),
      `   ${l.cantidad} x ${formatearPrecio(l.precioUnitario)} = ${formatearPrecio(l.subtotal)}`,
    ].join("\n");
  });

  return [
    "¡Hola AIKIR! Quiero hacer este pedido:",
    "",
    ...datos,
    "",
    "*Productos*",
    ...productos,
    "",
    `*Total:* ${formatearPrecio(total)}`,
    "La entrega se coordina aparte.",
    "",
    "Quedo atenta/o a la confirmación del pedido. ¡Gracias!",
  ].join("\n");
}

/** Enlace wa.me con el mensaje correctamente codificado. El número va solo con dígitos. */
export function urlWhatsapp(numero: string, mensaje: string): string {
  const digitos = numero.replace(/\D/g, "");
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`;
}
