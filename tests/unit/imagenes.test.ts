import { describe, expect, it } from "vitest";
import {
  claveConAncho,
  claveEsDelProducto,
  claveOriginal,
  clavePrevia,
  clavePublica,
  clavesDeVersiones,
  detectarFormato,
  esIdImagen,
  esIdProducto,
  quitarMetadatosWebp,
  srcSet,
} from "@/domain/imagenes";

const bytes = (...b: number[]) =>
  Uint8Array.from([...b, ...new Array(Math.max(0, 16 - b.length)).fill(0)]);
const texto = (s: string, relleno = 16) =>
  Uint8Array.from([...s].map((c) => c.charCodeAt(0)).concat(new Array(relleno).fill(0)));

describe("detectarFormato (firma real del archivo)", () => {
  it("reconoce JPEG, PNG, WebP y HEIC", () => {
    expect(detectarFormato(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(detectarFormato(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    expect(detectarFormato(texto("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(detectarFormato(texto("\0\0\0\x18ftypheic"))).toBe("heic");
    expect(detectarFormato(texto("\0\0\0\x18ftypmif1"))).toBe("heic");
  });

  it("rechaza ejecutables, texto, SVG, GIF y archivos truncados aunque se llamen .jpg", () => {
    expect(detectarFormato(texto("MZ\x90\0\x03\0\0\0\x04\0\0\0\xff\xff"))).toBeNull(); // .exe
    expect(detectarFormato(texto("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(detectarFormato(texto("GIF89a\x01\0\x01\0\x80\0\0"))).toBeNull();
    expect(detectarFormato(texto("#!/bin/sh\nrm -rf /"))).toBeNull();
    expect(detectarFormato(new Uint8Array([0xff, 0xd8]))).toBeNull();
    expect(detectarFormato(new Uint8Array())).toBeNull();
  });

  it("no confunde un ZIP ni un RIFF que no es WebP", () => {
    expect(detectarFormato(texto("PK\x03\x04\x14\0\0\0\x08\0"))).toBeNull();
    expect(detectarFormato(texto("RIFF\0\0\0\0WAVEfmt "))).toBeNull();
  });
});

describe("nombres de archivos", () => {
  it("arma las claves con una convención estable", () => {
    expect(claveOriginal("prd_a1", "img_b2", "jpeg")).toBe("prd_a1/img_b2.jpg");
    expect(claveOriginal("prd_a1", "img_b2", "heic")).toBe("prd_a1/img_b2.heic");
    expect(clavePublica("prd_a1", "img_b2")).toBe("prd_a1/img_b2.webp");
    expect(clavePrevia("prd_a1", "img_b2", "sin_fondo", 800)).toBe(
      "previas/prd_a1/img_b2-sin_fondo-800.webp",
    );
  });

  it("deriva las versiones de 400 y 800 de la clave pública", () => {
    expect(claveConAncho("prd_a1/img_b2.webp", 400)).toBe("prd_a1/img_b2-400.webp");
    expect(claveConAncho("prd_a1/img_b2.webp", 800)).toBe("prd_a1/img_b2-800.webp");
    expect(claveConAncho("prd_a1/img_b2.webp", 1200)).toBe("prd_a1/img_b2.webp");
    expect(clavesDeVersiones("prd_a1/img_b2.webp")).toHaveLength(3);
  });

  it("arma el srcset sin dobles barras", () => {
    expect(srcSet("prd_a1/img_b2.webp", "https://img.ejemplo.test/")).toBe(
      "https://img.ejemplo.test/prd_a1/img_b2-400.webp 400w, https://img.ejemplo.test/prd_a1/img_b2-800.webp 800w, https://img.ejemplo.test/prd_a1/img_b2.webp 1200w",
    );
  });
});

describe("validación de ids y claves del navegador", () => {
  it("solo acepta ids con el formato esperado", () => {
    expect(esIdProducto("prd_abc123")).toBe(true);
    expect(esIdImagen("img_abc123")).toBe(true);
    for (const mal of ["", "prd_", "../x", "prd_a/b", "prd_a b", "img_abc123"])
      expect(esIdProducto(mal)).toBe(false);
    for (const mal of ["", "img_", "img_../x", "prd_abc"]) expect(esIdImagen(mal)).toBe(false);
  });

  it("impide pedir archivos de otro producto o salir de la carpeta", () => {
    expect(claveEsDelProducto("previas/prd_a1/img_b2-optimizada-800.webp", "prd_a1")).toBe(true);
    expect(claveEsDelProducto("prd_a1/img_b2.jpg", "prd_a1")).toBe(true);
    expect(claveEsDelProducto("previas/prd_otro/img_b2-optimizada-800.webp", "prd_a1")).toBe(false);
    expect(claveEsDelProducto("previas/prd_a1/../prd_otro/x.webp", "prd_a1")).toBe(false);
    expect(claveEsDelProducto("prd_a1/script.js", "prd_a1")).toBe(false);
  });
});

describe("quitarMetadatosWebp", () => {
  const u32 = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255];
  const chunk = (id: string, datos: number[]) => [
    ...[...id].map((c) => c.charCodeAt(0)),
    ...u32(datos.length),
    ...datos,
    ...(datos.length % 2 ? [0] : []),
  ];
  const webp = (...chunks: number[][]) => {
    const cuerpo = chunks.flat();
    return Uint8Array.from([
      ...[..."RIFF"].map((c) => c.charCodeAt(0)),
      ...u32(4 + cuerpo.length),
      ...[..."WEBP"].map((c) => c.charCodeAt(0)),
      ...cuerpo,
    ]).buffer;
  };
  const texto = (b: ArrayBuffer) => Buffer.from(b).toString("latin1");

  const imagen = [1, 2, 3, 4, 5]; // tamaño impar: lleva relleno
  const original = webp(
    chunk("VP8X", [0x10 | 0x08 | 0x04, 0, 0, 0, 0xff, 0, 0, 0xff, 0, 0]),
    chunk("ICCP", [9, 9, 9, 9]),
    chunk("VP8 ", imagen),
    chunk("EXIF", [...Buffer.from("CamaraDePrueba GPS")]),
    chunk("XMP ", [...Buffer.from("<x:xmpmeta/>")]),
  );

  it("elimina EXIF y XMP (GPS, cámara) y conserva los píxeles y el perfil de color", () => {
    const r = quitarMetadatosWebp(original);
    const t = texto(r);
    expect(t).not.toContain("EXIF");
    expect(t).not.toContain("XMP ");
    expect(t).not.toContain("CamaraDePrueba");
    expect(t).toContain("ICCP");
    expect(t).toContain("VP8 ");
    expect(r.byteLength).toBeLessThan(original.byteLength);
  });

  it("deja el contenedor consistente: tamaño RIFF correcto y banderas de EXIF/XMP apagadas", () => {
    const r = new Uint8Array(quitarMetadatosWebp(original));
    const tamanoRiff = r[4]! | (r[5]! << 8) | (r[6]! << 16) | (r[7]! << 24);
    expect(tamanoRiff).toBe(r.length - 8);
    expect(r.length % 2).toBe(0);
    expect(r[20]).toBe(0x10); // solo queda la bandera de alfa
  });

  it("no toca el contenido de la imagen", () => {
    const r = texto(quitarMetadatosWebp(original));
    expect(r).toContain("VP8 \x05\0\0\0\x01\x02\x03\x04\x05\0");
  });

  it("un WebP sin metadatos queda idéntico y lo que no es WebP se devuelve sin cambios", () => {
    const limpio = webp(chunk("VP8 ", imagen));
    expect(new Uint8Array(quitarMetadatosWebp(limpio))).toEqual(new Uint8Array(limpio));
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, ...new Array(30).fill(7)]).buffer;
    expect(quitarMetadatosWebp(jpeg)).toBe(jpeg);
    const truncado = original.slice(0, 40);
    expect(quitarMetadatosWebp(truncado)).toBe(truncado);
  });
});
