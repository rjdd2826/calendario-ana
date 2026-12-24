const ACTOS = new Set(["abrazo", "beso", "baile", "sofa", "corazon", "foto"]);
const coord = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? Math.max(-4, Math.min(4, value)) : 0;

/** Deja pasar solo mensajes conocidos, con los campos que se esperan. */
export function limpiarMensaje(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== "string" || raw.length > 1_000) return null;
  let m: Record<string, unknown>;
  try { m = JSON.parse(raw) as Record<string, unknown>; } catch { return null; }
  if (!m || typeof m !== "object") return null;
  switch (m.t) {
    case "ir": return { t: "ir", x: coord(m.x), z: coord(m.z) };
    case "acto": return ACTOS.has(String(m.k)) ? { t: "acto", k: String(m.k), x: coord(m.x), z: coord(m.z) } : null;
    case "decir": { const texto = typeof m.texto === "string" ? m.texto.trim().slice(0, 140) : ""; return texto ? { t: "decir", texto } : null; }
    case "etapa": return { t: "etapa", etapa: String(m.etapa).slice(0, 24) };
    case "musica": return { t: "musica", i: Number.isInteger(m.i) ? Math.max(-1, Math.min(20, m.i as number)) : -1 };
    case "timbre": case "abre": case "dentro": return { t: m.t };
    default: return null;
  }
}
