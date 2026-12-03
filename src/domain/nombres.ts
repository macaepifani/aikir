/**
 * Ideas de nombres para productos: «{Prenda} {Temática}». Una temática es el nombre de un estampado o
 * colección (por ejemplo «Eclora»), y el mismo estampado se usa en varias prendas:
 * «Top Eclora», «Biker Eclora», «Short Eclora».
 *
 * No hay columna nueva en la planilla: la temática se reconoce a partir de los nombres ya cargados.
 */

const sinTildes = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Primera letra de cada palabra en mayúscula («eclora noche» → «Eclora Noche»). */
export function capitalizar(texto: string): string {
  return texto
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((p) => (p ? p.charAt(0).toLocaleUpperCase("es-AR") + p.slice(1) : p))
    .join(" ");
}

/** Limpia la temática escrita a mano: sin espacios de más y sin símbolos que Sheets leería como fórmula. */
export function limpiarTematica(texto: string): string {
  return capitalizar(texto.replace(/^[=+\-@\s]+/, ""));
}

export interface IdeaDeNombre {
  nombre: string;
  tipo: string;
  /** Ya hay un producto con este nombre */
  existe: boolean;
}

/** Un nombre por cada tipo de prenda: «Top Eclora», «Biker Eclora»… marcando los que ya existen. */
export function sugerirNombres(
  tematica: string,
  tipos: readonly string[],
  existentes: readonly string[],
): IdeaDeNombre[] {
  const t = limpiarTematica(tematica);
  if (!t) return [];
  const usados = new Set(existentes.map(sinTildes));
  return tipos.map((tipo) => {
    const nombre = `${tipo} ${t}`;
    return { nombre, tipo, existe: usados.has(sinTildes(nombre)) };
  });
}

/** Separa «Top Eclora» en { tipo: «Top», tematica: «Eclora» } si empieza con un tipo de prenda conocido. */
export function separarNombre(
  nombre: string,
  tipos: readonly string[],
): { tipo: string; tematica: string } | null {
  const limpio = nombre.replace(/\s+/g, " ").trim();
  const norm = sinTildes(limpio);
  // Primero los tipos más largos, para que «Calza larga» gane sobre «Calza»
  for (const tipo of [...tipos].sort((a, b) => b.length - a.length)) {
    const prefijo = `${sinTildes(tipo)} `;
    if (norm.startsWith(prefijo) && limpio.length > tipo.length + 1) {
      return { tipo, tematica: limpio.slice(tipo.length + 1).trim() };
    }
  }
  return null;
}

export interface TematicaConocida {
  tematica: string;
  /** Tipos de prenda ya creados con esta temática */
  tipos: string[];
}

/** Temáticas que ya se usaron, deducidas de los nombres de los productos existentes. */
export function tematicasConocidas(
  existentes: readonly string[],
  tipos: readonly string[],
): TematicaConocida[] {
  const porClave = new Map<string, TematicaConocida>();
  for (const nombre of existentes) {
    const partes = separarNombre(nombre, tipos);
    if (!partes) continue;
    const clave = sinTildes(partes.tematica);
    const actual = porClave.get(clave) ?? { tematica: partes.tematica, tipos: [] };
    if (!actual.tipos.includes(partes.tipo)) actual.tipos.push(partes.tipo);
    porClave.set(clave, actual);
  }
  return [...porClave.values()].sort((a, b) => a.tematica.localeCompare(b.tematica, "es"));
}
