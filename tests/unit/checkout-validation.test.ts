import { describe, expect, it } from "vitest";
import { parsearModalidades, requiereDireccion } from "@/domain/entrega";
import { esOrigenPermitido } from "@/lib/origin";
import { crearCompradorSchema, solicitudValidacionSchema } from "@/validation/checkout";

const MODALIDADES = parsearModalidades("Envío a domicilio;Retiro;Envíos a todo el país");

describe("solicitudValidacionSchema", () => {
  it("acepta solo variante y cantidad", () => {
    expect(
      solicitudValidacionSchema.safeParse({ items: [{ variantId: "var_ab1", cantidad: 2 }] })
        .success,
    ).toBe(true);
  });

  it("rechaza carritos vacíos, cantidades fuera de rango e ids raros", () => {
    const malos = [
      { items: [] },
      { items: [{ variantId: "var_ab1", cantidad: 0 }] },
      { items: [{ variantId: "var_ab1", cantidad: 100 }] },
      { items: [{ variantId: "var_ab1", cantidad: 1.5 }] },
      { items: [{ variantId: "'; DROP", cantidad: 1 }] },
      { items: Array.from({ length: 51 }, () => ({ variantId: "var_a", cantidad: 1 })) },
      {},
    ];
    for (const m of malos) expect(solicitudValidacionSchema.safeParse(m).success).toBe(false);
  });
});

describe("modalidades de entrega", () => {
  it("se leen de la variable separadas por punto y coma", () => {
    expect(MODALIDADES).toEqual(["Envío a domicilio", "Retiro", "Envíos a todo el país"]);
    expect(parsearModalidades(undefined)).toEqual([]);
  });
  it("todas piden dirección salvo el retiro", () => {
    expect(requiereDireccion("Retiro")).toBe(false);
    expect(requiereDireccion("Envío a domicilio")).toBe(true);
    expect(requiereDireccion("Envíos a todo el país")).toBe(true);
  });
});

describe("crearCompradorSchema", () => {
  const base = {
    nombreApellido: "Ana Pérez",
    telefono: "+54 9 261 555-1234",
    localidad: "Mendoza",
    modalidad: "Envío a domicilio",
    direccion: "Calle Falsa 123",
  };
  const schema = crearCompradorSchema(MODALIDADES);

  it("acepta un formulario completo", () => {
    expect(schema.safeParse(base).success).toBe(true);
  });

  it("retiro no pide dirección", () => {
    expect(schema.safeParse({ ...base, modalidad: "Retiro", direccion: "" }).success).toBe(true);
  });

  it("envío sin dirección es un error en el campo dirección", () => {
    const r = schema.safeParse({ ...base, direccion: "" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0]?.path).toEqual(["direccion"]);
  });

  it("detecta formulario incompleto o inválido", () => {
    expect(schema.safeParse({ ...base, nombreApellido: "A" }).success).toBe(false);
    expect(schema.safeParse({ ...base, telefono: "abc" }).success).toBe(false);
    expect(schema.safeParse({ ...base, telefono: "123" }).success).toBe(false);
    expect(schema.safeParse({ ...base, localidad: "" }).success).toBe(false);
    expect(schema.safeParse({ ...base, modalidad: "Drone" }).success).toBe(false);
  });
});

describe("esOrigenPermitido", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  const SITE = "https://aikir.example";

  it("acepta el propio sitio y rechaza otros orígenes o la ausencia de origen", () => {
    expect(esOrigenPermitido(h({ origin: "https://aikir.example" }), SITE, "aikir.example")).toBe(
      true,
    );
    expect(esOrigenPermitido(h({ origin: "https://malo.example" }), SITE, "aikir.example")).toBe(
      false,
    );
    expect(esOrigenPermitido(h({}), SITE, "aikir.example")).toBe(false);
  });

  it("usa Referer si no hay Origin", () => {
    expect(
      esOrigenPermitido(h({ referer: "https://aikir.example/carrito" }), SITE, "aikir.example"),
    ).toBe(true);
  });

  it("rechaza orígenes malformados", () => {
    expect(esOrigenPermitido(h({ origin: "no-es-url" }), SITE, "aikir.example")).toBe(false);
  });
});
