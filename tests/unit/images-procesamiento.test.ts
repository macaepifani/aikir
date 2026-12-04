import { describe, expect, it } from "vitest";
import { COLOR_FONDO_SIN_FONDO, ANCHOS } from "@/domain/imagenes";
import { CloudflareImageProcessing } from "@/integrations/cloudflare/images";

/** Binding de Cloudflare Images falso: registra qué transformaciones y salida se pidieron. */
function bindingFalso() {
  const llamadas: { transforms: unknown[]; salida: unknown }[] = [];
  const images = {
    input() {
      const registro = { transforms: [] as unknown[], salida: undefined as unknown };
      llamadas.push(registro);
      const t = {
        transform(x: unknown) {
          registro.transforms.push(x);
          return t;
        },
        async output(o: unknown) {
          registro.salida = o;
          return {
            image: () => new Response(new Uint8Array([1, 2, 3])).body as ReadableStream<Uint8Array>,
          };
        },
      };
      return t;
    },
  };
  return { images: images as unknown as Pick<ImagesBinding, "input">, llamadas };
}

const FOTO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer;

describe("CloudflareImageProcessing", () => {
  it("el color de fondo al quitar el fondo es #F7F6F2", () => {
    expect(COLOR_FONDO_SIN_FONDO).toBe("#F7F6F2");
  });

  it("quitar fondo usa segment=foreground y rellena con #F7F6F2 en las tres medidas", async () => {
    const { images, llamadas } = bindingFalso();
    await new CloudflareImageProcessing(images, true).removeBackground(FOTO);
    expect(llamadas).toHaveLength(ANCHOS.length);
    for (const l of llamadas) {
      expect(l.transforms[0]).toEqual({ segment: "foreground" });
      expect(l.salida).toMatchObject({ format: "image/webp", background: "#F7F6F2" });
    }
  });

  it("optimizar NO quita el fondo ni agrega color de relleno (la prenda y la foto quedan como están)", async () => {
    const { images, llamadas } = bindingFalso();
    await new CloudflareImageProcessing(images, true).optimizeImage(FOTO);
    for (const l of llamadas) {
      expect(JSON.stringify(l.transforms)).not.toContain("segment");
      expect(l.salida).not.toHaveProperty("background");
      expect(l.salida).toMatchObject({ format: "image/webp" });
    }
  });

  it("sin configuración, quitar fondo se niega", () => {
    const { images } = bindingFalso();
    expect(() => new CloudflareImageProcessing(images, false).removeBackground(FOTO)).toThrow(
      /requiere configuración/i,
    );
  });
});
