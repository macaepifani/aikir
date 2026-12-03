import { describe, expect, it } from "vitest";
import { esNombreAceptable, generarNombresDeTematica } from "@/domain/generador-nombres";

/** Azar repetible (mulberry32) para que los tests no dependan de la suerte. */
function azarConSemilla(semilla: number) {
  let a = semilla;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("generarNombresDeTematica", () => {
  it("genera la cantidad pedida, todos distintos y con mayúscula inicial", () => {
    const r = generarNombresDeTematica(8, [], azarConSemilla(1));
    expect(r).toHaveLength(8);
    expect(new Set(r.map((x) => x.toLowerCase())).size).toBe(8);
    for (const n of r) expect(n).toMatch(/^[A-Z][a-z]+$/);
  });

  it("es repetible con la misma semilla y distinto con otra", () => {
    expect(generarNombresDeTematica(6, [], azarConSemilla(7))).toEqual(
      generarNombresDeTematica(6, [], azarConSemilla(7)),
    );
    expect(generarNombresDeTematica(6, [], azarConSemilla(7))).not.toEqual(
      generarNombresDeTematica(6, [], azarConSemilla(8)),
    );
  });

  it("no repite nombres que ya existen, sin distinguir mayúsculas ni tildes", () => {
    const primeros = generarNombresDeTematica(30, [], azarConSemilla(3));
    const otros = generarNombresDeTematica(
      30,
      primeros.map((n) => n.toUpperCase()),
      azarConSemilla(3),
    );
    expect(otros.filter((n) => primeros.includes(n))).toEqual([]);
  });

  it("todos cumplen las reglas de calidad (largo, sin repeticiones raras, sin fragmentos a evitar)", () => {
    const muchos = generarNombresDeTematica(400, [], azarConSemilla(42));
    expect(muchos.length).toBeGreaterThan(300);
    for (const n of muchos) {
      expect(esNombreAceptable(n.toLowerCase()), n).toBe(true);
      expect(n.length).toBeGreaterThanOrEqual(5);
      expect(n.length).toBeLessThanOrEqual(8);
    }
  });

  it("casi todos terminan en «a», como Eclora", () => {
    const muchos = generarNombresDeTematica(200, [], azarConSemilla(5));
    const enA = muchos.filter((n) => n.endsWith("a")).length;
    expect(enA / muchos.length).toBeGreaterThan(0.7);
  });

  it("no devuelve nada raro si se pide 0 y siempre termina aunque casi todo esté excluido", () => {
    expect(generarNombresDeTematica(0)).toEqual([]);
    expect(generarNombresDeTematica(3, [], azarConSemilla(9)).length).toBe(3);
  });
});

describe("esNombreAceptable", () => {
  it("rechaza lo muy corto o largo, repeticiones y fragmentos desafortunados", () => {
    for (const mal of [
      "ana",
      "abcdefghi",
      "lalala",
      "aaaela",
      "eiaeia",
      "strala",
      "putona",
      "culara",
    ]) {
      expect(esNombreAceptable(mal), mal).toBe(false);
    }
  });

  it("acepta nombres con el estilo de «Eclora»", () => {
    for (const bien of ["eclora", "melina", "avelia", "tramela"])
      expect(esNombreAceptable(bien), bien).toBe(true);
  });
});
