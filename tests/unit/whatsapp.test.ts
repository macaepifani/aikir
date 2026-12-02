import { describe, expect, it } from "vitest";
import type { LineaPedido } from "@/domain/checkout";
import { construirMensajePedido, limpiarTexto, urlWhatsapp } from "@/domain/whatsapp";

const linea = (p: Partial<LineaPedido>): LineaPedido => ({
  variantId: "var_1",
  productoId: "prd_1",
  slug: "producto-uno",
  nombre: "Producto uno",
  talle: "M",
  color: "Negro",
  codigoColor: "#000000",
  imagen: null,
  cantidad: 2,
  precioUnitario: 10000,
  subtotal: 20000,
  ...p,
});

const comprador = {
  nombreApellido: "Ana Pérez",
  telefono: "261 555-1234",
  localidad: "Mendoza",
  modalidad: "Envío a domicilio",
  direccion: "Calle Falsa 123",
};

describe("construirMensajePedido", () => {
  const mensaje = construirMensajePedido(comprador, [
    linea({}),
    linea({
      variantId: "var_3",
      nombre: "Producto dos",
      color: "Arena",
      talle: "L",
      cantidad: 1,
      precioUnitario: 15000,
      subtotal: 15000,
    }),
  ]);

  it("incluye saludo, datos del comprador y modalidad", () => {
    expect(mensaje).toContain("Hola AIKIR");
    expect(mensaje).toContain("*Nombre:* Ana Pérez");
    expect(mensaje).toContain("*Teléfono:* 261 555-1234");
    expect(mensaje).toContain("*Localidad:* Mendoza");
    expect(mensaje).toContain("*Modalidad:* Envío a domicilio");
    expect(mensaje).toContain("*Dirección:* Calle Falsa 123");
  });

  it("detalla producto, color, talle, cantidad, precio unitario y subtotal", () => {
    expect(mensaje).toContain("1. Producto uno");
    expect(mensaje).toContain("Color: Negro · Talle: M");
    expect(mensaje).toMatch(/2 x \$\s?10\.000 = \$\s?20\.000/);
    expect(mensaje).toContain("2. Producto dos");
  });

  it("muestra el total, aclara que la entrega se coordina y que no está confirmado", () => {
    expect(mensaje).toMatch(/\*Total:\* \$\s?35\.000/);
    expect(mensaje).toContain("La entrega se coordina aparte");
    expect(mensaje).toContain("confirmación del pedido");
  });

  it("omite la dirección si no corresponde (retiro)", () => {
    const m = construirMensajePedido({ ...comprador, modalidad: "Retiro", direccion: undefined }, [
      linea({}),
    ]);
    expect(m).not.toContain("Dirección");
  });

  it("no deja que el comprador rompa el formato ni meta saltos de línea", () => {
    const m = construirMensajePedido({ ...comprador, nombreApellido: "*Ana*\n\n*Total:* $1" }, [
      linea({}),
    ]);
    expect(m).toContain("*Nombre:* Ana Total: $1");
    expect(m.match(/\*Total:\*/g)).toHaveLength(1);
  });
});

describe("limpiarTexto", () => {
  it("quita símbolos de formato, controles y espacios repetidos", () => {
    expect(limpiarTexto("  _a_ \t *b*\r\n~c~  ")).toBe("a b c");
  });
});

describe("urlWhatsapp", () => {
  it("usa solo dígitos del número y codifica el mensaje", () => {
    const url = urlWhatsapp("+54 9 261 387-8428", "Hola & ¿qué tal?\nTotal: $10.000 100%");
    expect(url.startsWith("https://wa.me/5492613878428?text=")).toBe(true);
    const texto = url.split("?text=")[1] ?? "";
    expect(texto).not.toMatch(/[\s&\n]/);
    expect(decodeURIComponent(texto)).toBe("Hola & ¿qué tal?\nTotal: $10.000 100%");
  });
});
