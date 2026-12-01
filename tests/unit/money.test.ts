import { describe, expect, it } from "vitest";
import { formatearPrecio } from "@/lib/money";

describe("formatearPrecio", () => {
  it("formatea pesos sin decimales", () => {
    expect(formatearPrecio(15999)).toMatch(/^\$\s?15\.999$/);
  });
  it("rechaza decimales y negativos", () => {
    expect(() => formatearPrecio(10.5)).toThrow(RangeError);
    expect(() => formatearPrecio(-1)).toThrow(RangeError);
  });
});
