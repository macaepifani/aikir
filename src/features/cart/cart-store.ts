import { leerCarritoGuardado, type CartItem } from "@/domain/cart";

const CLAVE = "aikir:carrito:v1";
const VACIO: CartItem[] = [];

let items: CartItem[] = VACIO;
let cargado = false;
const oyentes = new Set<() => void>();

function cargar() {
  if (cargado || typeof window === "undefined") return;
  cargado = true;
  try {
    items = leerCarritoGuardado(window.localStorage.getItem(CLAVE));
  } catch {
    items = VACIO; // localStorage bloqueado (modo privado, etc.): el carrito vive solo en memoria
  }
  // Mantiene sincronizadas varias pestañas abiertas
  window.addEventListener("storage", (e) => {
    if (e.key !== CLAVE) return;
    items = leerCarritoGuardado(e.newValue);
    avisar();
  });
}

const avisar = () => oyentes.forEach((o) => o());

export function suscribir(oyente: () => void): () => void {
  cargar();
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function obtenerItems(): CartItem[] {
  cargar();
  return items;
}

export const obtenerItemsServidor = (): CartItem[] => VACIO;

/** Reemplaza el contenido del carrito y lo guarda. Solo guarda producto, variante y cantidad. */
export function guardarItems(siguiente: CartItem[]): void {
  items = siguiente.length === 0 ? VACIO : siguiente;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(items));
  } catch {
    /* sin almacenamiento disponible: se mantiene en memoria */
  }
  avisar();
}
