export type RespuestaAdmin<T = unknown> =
  | { ok: true; datos: T }
  | {
      ok: false;
      mensaje: string;
      conflicto?: boolean;
      campos?: { campo: string; mensaje: string }[];
    };

/** Llama a un endpoint de administración y normaliza éxito, conflicto (409) y errores. */
export async function llamarAdmin<T = unknown>(
  url: string,
  metodo: "POST" | "PUT",
  cuerpo?: unknown,
): Promise<RespuestaAdmin<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    return { ok: false, mensaje: "No hay conexión. Revisá tu internet y reintentá." };
  }
  const json = (await res.json().catch(() => ({}))) as {
    error?: string;
    conflicto?: boolean;
    campos?: { campo: string; mensaje: string }[];
  };
  if (res.ok) return { ok: true, datos: json as T };
  return {
    ok: false,
    mensaje: json.error ?? "No se pudo guardar, reintentá.",
    conflicto: json.conflicto,
    campos: json.campos,
  };
}
