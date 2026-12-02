import { describe, expect, it } from "vitest";
import {
  ANCHOS,
  type ImageProcessingService,
  type ImageStorageService,
  type ObjetoAlmacenado,
  type VersionesProcesadas,
} from "@/domain/imagenes";
import { ErrorDeProcesamiento, ImagenesAdminService } from "@/services/imagenes-admin-service";
import {
  NoEncontradoError,
  ProductAdminService,
  ValidacionNegocioError,
} from "@/services/product-admin-service";
import { FakeAdminStore } from "../helpers/fake-admin-store";

const JPEG = (() => {
  const b = new Uint8Array(64);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return b.buffer;
})();
const HEIC = (() => {
  const b = new Uint8Array(64);
  b.set([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]);
  return b.buffer;
})();
const EXE = (() => {
  const b = new Uint8Array(64);
  b.set([0x4d, 0x5a, 0x90, 0x00]);
  return b.buffer;
})();

class AlmacenFalso implements ImageStorageService {
  privado = new Map<string, ArrayBuffer>();
  publico = new Map<string, ArrayBuffer>();
  private cuerpo(b: ArrayBuffer): ObjetoAlmacenado {
    return {
      cuerpo: new Response(b.slice(0)).body as ReadableStream<Uint8Array>,
      tipoContenido: "image/webp",
    };
  }
  async putOriginal(c: string, b: ArrayBuffer) {
    this.privado.set(c, b);
  }
  async putPrevia(c: string, b: ArrayBuffer) {
    this.privado.set(c, b);
  }
  async getPrivado(c: string) {
    const b = this.privado.get(c);
    return b ? this.cuerpo(b) : null;
  }
  async publicar(previa: string, publica: string) {
    const b = this.privado.get(previa);
    if (!b) throw new Error("sin previa");
    this.publico.set(publica, b);
  }
  async deletePrivado(c: string[]) {
    c.forEach((k) => this.privado.delete(k));
  }
  async deletePublico(c: string[]) {
    c.forEach((k) => this.publico.delete(k));
  }
}

function procesadorFalso(opts: { fondo?: boolean; falla?: boolean } = {}): ImageProcessingService {
  const versiones = (marca: number): VersionesProcesadas =>
    Object.fromEntries(
      ANCHOS.map((a) => [a, new Uint8Array([marca, a % 256]).buffer]),
    ) as VersionesProcesadas;
  return {
    isBackgroundRemovalEnabled: () => opts.fondo ?? false,
    optimizeImage: async () => {
      if (opts.falla) throw new Error("boom");
      return versiones(1);
    },
    removeBackground: async () => versiones(2),
  };
}

function armar(opts: Parameters<typeof procesadorFalso>[0] = {}) {
  const store = new FakeAdminStore();
  const admin = new ProductAdminService({
    store,
    ahora: () => new Date("2026-07-01T12:00:00.000Z"),
  });
  const almacen = new AlmacenFalso();
  const servicio = new ImagenesAdminService(almacen, procesadorFalso(opts), admin);
  return { store, admin, almacen, servicio };
}

const subirYAprobar = async (s: ReturnType<typeof armar>, productoId: string, imagenId: string) => {
  await s.servicio.subir({ productoId, imagenId, bytes: JPEG });
  return s.servicio.aprobar({ productoId, imagenId, tipo: "optimizada" });
};

describe("subir", () => {
  it("guarda el original intacto y las 3 vistas previas, sin tocar la planilla", async () => {
    const { servicio, almacen, store } = armar();
    const r = await servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    expect(r).toMatchObject({
      formato: "jpeg",
      originalVisible: true,
      quitarFondoDisponible: false,
    });
    expect(almacen.privado.get("prd_2/img_n1.jpg")).toBe(JPEG);
    expect([...almacen.privado.keys()].filter((k) => k.startsWith("previas/"))).toHaveLength(3);
    expect(almacen.publico.size).toBe(0);
    expect(store.escrituras).toHaveLength(0);
  });

  it("un reintento con el mismo id no duplica archivos", async () => {
    const { servicio, almacen } = armar();
    await servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    await servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    expect(almacen.privado.size).toBe(4);
  });

  it("rechaza archivos que no son fotos aunque se llamen .jpg, vacíos o de más de 15 MB", async () => {
    const { servicio, almacen } = armar();
    for (const bytes of [EXE, new ArrayBuffer(0), new ArrayBuffer(16 * 1024 * 1024)]) {
      await expect(
        servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes }),
      ).rejects.toBeInstanceOf(ValidacionNegocioError);
    }
    expect(almacen.privado.size).toBe(0);
  });

  it("rechaza ids que intentan salir de la carpeta y productos inexistentes o eliminados", async () => {
    const { servicio } = armar();
    await expect(
      servicio.subir({ productoId: "../x", imagenId: "img_n1", bytes: JPEG }),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
    await expect(
      servicio.subir({ productoId: "prd_2", imagenId: "img_../x", bytes: JPEG }),
    ).rejects.toBeInstanceOf(ValidacionNegocioError);
    await expect(
      servicio.subir({ productoId: "prd_nope", imagenId: "img_n1", bytes: JPEG }),
    ).rejects.toBeInstanceOf(NoEncontradoError);
    await expect(
      servicio.subir({ productoId: "prd_5", imagenId: "img_n1", bytes: JPEG }),
    ).rejects.toBeInstanceOf(NoEncontradoError);
  });

  it("si el procesamiento falla informa un error claro (HEIC sugiere JPEG)", async () => {
    const { servicio } = armar({ falla: true });
    await expect(
      servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: HEIC }),
    ).rejects.toThrow(/JPEG/);
    await expect(
      servicio.subir({ productoId: "prd_2", imagenId: "img_n2", bytes: JPEG }),
    ).rejects.toBeInstanceOf(ErrorDeProcesamiento);
  });

  it("HEIC se acepta, pero el navegador no podrá mostrar el original", async () => {
    const { servicio } = armar();
    expect(
      (await servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: HEIC }))
        .originalVisible,
    ).toBe(false);
  });
});

describe("quitar fondo (opcional)", () => {
  it("sin configuración responde «requiere configuración» y no genera nada", async () => {
    const { servicio, almacen } = armar({ fondo: false });
    await servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    await expect(servicio.quitarFondo("prd_2", "img_n1")).rejects.toThrow(
      /requiere configuración/i,
    );
    expect([...almacen.privado.keys()].some((k) => k.includes("sin_fondo"))).toBe(false);
  });

  it("habilitado genera las versiones sin fondo SIN reemplazar las optimizadas", async () => {
    const { servicio, almacen } = armar({ fondo: true });
    await servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    await servicio.quitarFondo("prd_2", "img_n1");
    expect(almacen.privado.has("previas/prd_2/img_n1-sin_fondo-800.webp")).toBe(true);
    expect(
      new Uint8Array(
        almacen.privado.get("previas/prd_2/img_n1-optimizada-800.webp") as ArrayBuffer,
      )[0],
    ).toBe(1);
    expect(
      new Uint8Array(
        almacen.privado.get("previas/prd_2/img_n1-sin_fondo-800.webp") as ArrayBuffer,
      )[0],
    ).toBe(2);
  });

  it("falla con claridad si no existe la original", async () => {
    const { servicio } = armar({ fondo: true });
    await expect(servicio.quitarFondo("prd_2", "img_nada")).rejects.toBeInstanceOf(
      NoEncontradoError,
    );
  });
});

describe("aprobar", () => {
  it("publica las 3 versiones y registra la fila: la primera foto queda como principal", async () => {
    const s = armar();
    const imagen = await subirYAprobar(s, "prd_2", "img_n1");
    expect([...s.almacen.publico.keys()].sort()).toEqual([
      "prd_2/img_n1-400.webp",
      "prd_2/img_n1-800.webp",
      "prd_2/img_n1.webp",
    ]);
    expect(imagen).toMatchObject({
      id: "img_n1",
      productoId: "prd_2",
      clavePublica: "prd_2/img_n1.webp",
      claveOriginal: "prd_2/img_n1.jpg",
      orden: 1,
      esPrincipal: true,
      tipo: "optimizada",
    });
    const guardada = (await s.admin.leerPanel()).imagenes.find((i) => i.id === "img_n1");
    expect(guardada?.clavePublica).toBe("prd_2/img_n1.webp");
  });

  it("la segunda foto va a continuación y no es principal; aprobar dos veces no duplica", async () => {
    const s = armar();
    await subirYAprobar(s, "prd_2", "img_n1");
    const segunda = await subirYAprobar(s, "prd_2", "img_n2");
    expect(segunda).toMatchObject({ orden: 2, esPrincipal: false });
    await s.servicio.aprobar({ productoId: "prd_2", imagenId: "img_n2", tipo: "optimizada" });
    expect(
      (await s.admin.leerPanel()).imagenes.filter((i) => i.productoId === "prd_2"),
    ).toHaveLength(2);
  });

  it("puede aprobar la versión sin fondo y lo deja registrado", async () => {
    const s = armar({ fondo: true });
    await s.servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    await s.servicio.quitarFondo("prd_2", "img_n1");
    const imagen = await s.servicio.aprobar({
      productoId: "prd_2",
      imagenId: "img_n1",
      tipo: "sin_fondo",
    });
    expect(imagen.tipo).toBe("sin_fondo");
    expect(new Uint8Array(s.almacen.publico.get("prd_2/img_n1-800.webp") as ArrayBuffer)[0]).toBe(
      2,
    );
  });

  it("sin vista previa no aprueba ni escribe en la planilla", async () => {
    const s = armar();
    await expect(
      s.servicio.aprobar({ productoId: "prd_2", imagenId: "img_zz", tipo: "optimizada" }),
    ).rejects.toBeInstanceOf(NoEncontradoError);
    expect(s.store.escrituras).toHaveLength(0);
  });
});

describe("descartar", () => {
  it("borra el original y las previas de una foto no aprobada", async () => {
    const s = armar({ fondo: true });
    await s.servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    await s.servicio.quitarFondo("prd_2", "img_n1");
    await s.servicio.descartar("prd_2", "img_n1");
    expect(s.almacen.privado.size).toBe(0);
  });

  it("no permite descartar una foto ya aprobada", async () => {
    const s = armar();
    await subirYAprobar(s, "prd_2", "img_n1");
    await expect(s.servicio.descartar("prd_2", "img_n1")).rejects.toBeInstanceOf(
      ValidacionNegocioError,
    );
    expect(s.almacen.publico.size).toBe(3);
  });
});

describe("ordenar y foto principal", () => {
  it("reordena y cambia la principal (siempre hay exactamente una)", async () => {
    const s = armar();
    await s.servicio.ordenar("prd_1", ["img_2", "img_1"], "img_2");
    const fotos = (await s.admin.leerPanel()).imagenes.filter((i) => i.productoId === "prd_1");
    expect(fotos.find((i) => i.id === "img_2")).toMatchObject({ orden: 1, esPrincipal: true });
    expect(fotos.find((i) => i.id === "img_1")).toMatchObject({ orden: 2, esPrincipal: false });
    expect(fotos.filter((i) => i.esPrincipal)).toHaveLength(1);
  });

  it("rechaza listas incompletas, con repetidos, ajenas o con una principal que no está", async () => {
    const s = armar();
    for (const [ids, principal] of [
      [["img_1"], "img_1"],
      [["img_1", "img_1"], "img_1"],
      [["img_1", "img_2", "img_x"], "img_1"],
      [["img_1", "img_2"], "img_x"],
    ] as const) {
      await expect(s.servicio.ordenar("prd_1", [...ids], principal)).rejects.toBeInstanceOf(
        ValidacionNegocioError,
      );
    }
    expect(s.store.escrituras).toHaveLength(0);
  });
});

describe("quitar foto", () => {
  it("si era la principal, la siguiente pasa a serlo; borra lo público y conserva el original", async () => {
    const s = armar();
    await subirYAprobar(s, "prd_2", "img_n1");
    await subirYAprobar(s, "prd_2", "img_n2");
    await s.servicio.quitar("prd_2", "img_n1", false);

    const fotos = (await s.admin.leerPanel()).imagenes.filter((i) => i.productoId === "prd_2");
    expect(fotos.map((f) => [f.id, f.orden, f.esPrincipal])).toEqual([["img_n2", 1, true]]);
    expect([...s.almacen.publico.keys()].every((k) => k.includes("img_n2"))).toBe(true);
    expect(s.almacen.privado.has("prd_2/img_n1.jpg")).toBe(true);
  });

  it("solo borra el original si se pide de forma explícita", async () => {
    const s = armar();
    await subirYAprobar(s, "prd_2", "img_n1");
    await s.servicio.quitar("prd_2", "img_n1", true);
    expect(s.almacen.privado.has("prd_2/img_n1.jpg")).toBe(false);
  });

  it("la fila se vacía pero no se pierde el resto de la pestaña", async () => {
    const s = armar();
    const antes = s.store.filas.Imagenes.length;
    await s.servicio.quitar("prd_1", "img_1", false);
    expect(s.store.filas.Imagenes).toHaveLength(antes);
    expect((await s.admin.leerPanel()).imagenes.map((i) => i.id)).toEqual(["img_2"]);
  });

  it("falla si la foto no existe", async () => {
    const s = armar();
    await expect(s.servicio.quitar("prd_2", "img_nada", false)).rejects.toBeInstanceOf(
      NoEncontradoError,
    );
  });
});

describe("leerPrivado", () => {
  it("solo entrega archivos del producto pedido y rechaza rutas raras", async () => {
    const s = armar();
    await s.servicio.subir({ productoId: "prd_2", imagenId: "img_n1", bytes: JPEG });
    await expect(
      s.servicio.leerPrivado("prd_2", "previas/prd_2/img_n1-optimizada-800.webp"),
    ).resolves.toBeTruthy();
    for (const clave of [
      "previas/prd_1/img_1-optimizada-800.webp",
      "../prd_2/x.webp",
      "previas/prd_2/../prd_1/x.webp",
    ]) {
      await expect(s.servicio.leerPrivado("prd_2", clave)).rejects.toBeInstanceOf(
        ValidacionNegocioError,
      );
    }
    await expect(
      s.servicio.leerPrivado("prd_2", "previas/prd_2/no-existe-800.webp"),
    ).rejects.toBeInstanceOf(NoEncontradoError);
  });
});
