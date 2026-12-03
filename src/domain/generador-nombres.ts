/**
 * Generador de nombres inventados para las temáticas (estampados o colecciones), con el estilo de
 * «Eclora»: suaves, de tres sílabas, fáciles de pronunciar en español y casi siempre terminados en «a».
 * Los nombres no son palabras reales: conviene buscarlos en internet antes de usarlos como marca.
 */

type Azar = () => number;

/** a, e, o e i aparecen más seguido que u, para que suenen naturales */
const VOCALES_PESADAS = ["a", "a", "a", "e", "e", "i", "i", "o", "o", "u"] as const;

/** Consonantes simples. «c», «g» y «z» solo suenan claras antes de a, o, u. */
const CONSONANTES = ["b", "d", "f", "l", "m", "n", "r", "s", "t", "v", "c", "g", "z"] as const;
const SUAVES_ANTE_E_I = new Set(["c", "g", "z"]);
const GRUPOS = ["br", "cl", "cr", "fl", "pl", "tr"] as const;

/** Terminaciones frecuentes para el último sonido (femeninas, como «Eclora»). */
const FINALES = [
  "ra",
  "ra",
  "ra",
  "la",
  "la",
  "na",
  "na",
  "ma",
  "ta",
  "sa",
  "va",
  "lia",
  "nia",
  "ria",
] as const;

/** Vocales para empezar una palabra: la «u» inicial suena rara. */
const INICIALES = ["a", "e", "e", "i", "o"] as const;

/** Fragmentos que no queremos que aparezcan, por significados o sonidos desafortunados en español. */
const EVITAR = [
  "put",
  "cul",
  "caca",
  "cag",
  "mier",
  "pene",
  "tet",
  "sex",
  "porn",
  "pij",
  "chot",
  "cono",
  "coño",
  "gil",
  "mal",
  "muer",
  "odi",
  "sida",
  "nazi",
  "droga",
  "mata",
  "ladr",
  "robo",
  "gord",
  "feo",
  "vom",
  "pedo",
  "cola",
  "trola",
  "zorra",
  "bola",
  "pala",
  "mono",
  "vaca",
  "toro",
  "mula",
  "lela",
];

const elegir = <T>(lista: readonly T[], azar: Azar): T =>
  lista[Math.min(lista.length - 1, Math.floor(azar() * lista.length))] as T;

const consonanteValida = (c: string, vocal: string) =>
  !(SUAVES_ANTE_E_I.has(c) && (vocal === "e" || vocal === "i"));

/** Sílaba «consonante + vocal», evitando combinaciones como «ce», «gi» o «ze». */
function silabaSimple(azar: Azar): string {
  const vocal = elegir(VOCALES_PESADAS, azar);
  let c = elegir(CONSONANTES, azar);
  for (let i = 0; i < 6 && !consonanteValida(c, vocal); i++) c = elegir(CONSONANTES, azar);
  return consonanteValida(c, vocal) ? c + vocal : "l" + vocal;
}

/** Después de un grupo de consonantes la «u» suena áspera («gru», «plu»), así que se evita. */
const VOCALES_SUAVES = ["a", "a", "e", "e", "i", "o", "o"] as const;

function silabaConGrupo(azar: Azar): string {
  return elegir(GRUPOS, azar) + elegir(VOCALES_SUAVES, azar);
}

/** Una palabra candidata, en minúscula. Hay tres «moldes»; el primero reproduce el de «Eclora». */
function candidata(azar: Azar): string {
  const final = elegir(FINALES, azar);
  const molde = Math.floor(azar() * 10);
  // 40 %: vocal + grupo + final → e-clo-ra · 30 %: sílaba + sílaba + final → ma-li-ra · 30 %: vocal + sílaba + final → a-li-na
  if (molde < 4) return elegir(INICIALES, azar) + silabaConGrupo(azar) + final;
  if (molde < 7) return silabaSimple(azar) + silabaSimple(azar) + final;
  return elegir(INICIALES, azar) + silabaSimple(azar) + final;
}

/** Reglas de calidad: largo cómodo, sin repeticiones raras y sin fragmentos a evitar. */
export function esNombreAceptable(palabra: string): boolean {
  if (palabra.length < 5 || palabra.length > 8) return false;
  if (/(.)\1\1/.test(palabra)) return false; // tres letras iguales seguidas
  if (/(..)\1/.test(palabra)) return false; // sílaba repetida: «lala», «nana»
  // Sin vocales juntas (Doriira, Eplaana), salvo el cierre «ia» / «ea» (Avelia, Orenea)
  if (/[aeiou]{2}/.test(palabra.replace(/(ia|ea)$/, "a"))) return false;
  if (/[^aeiou]{3}/.test(palabra)) return false; // tres consonantes seguidas
  return !EVITAR.some((f) => palabra.includes(f));
}

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Genera `cantidad` nombres distintos con mayúscula inicial, sin repetir los `excluir`
 * (temáticas o nombres que ya existen). `azar` se puede inyectar para tener resultados repetibles en los tests.
 */
export function generarNombresDeTematica(
  cantidad: number,
  excluir: readonly string[] = [],
  azar: Azar = Math.random,
): string[] {
  const usados = new Set(excluir.map(normalizar));
  const resultado: string[] = [];
  for (let intento = 0; resultado.length < cantidad && intento < cantidad * 200; intento++) {
    const palabra = candidata(azar);
    if (!esNombreAceptable(palabra) || usados.has(palabra)) continue;
    usados.add(palabra);
    resultado.push(palabra.charAt(0).toLocaleUpperCase("es-AR") + palabra.slice(1));
  }
  return resultado;
}
