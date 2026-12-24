import { DurableObject } from "cloudflare:workers";
import { limpiarMensaje } from "./casita-mensajes";

type Quien = "ana" | "ricardo";
const QUIENES: readonly Quien[] = ["ana", "ricardo"];

/** Una sala para dos: reenvía lo que hace cada uno. Vive en memoria y no guarda nada. */
export class CasitaSala extends DurableObject {
  private sockets = new Map<Quien, WebSocket>();
  private dentro = new Set<Quien>();
  private pos: Partial<Record<Quien, { x: number; z: number }>> = {};
  private etapa = "";
  private timbre = false;
  private musica: { i: number; desde: number } | null = null;

  async fetch(request: Request): Promise<Response> {
    const quien = new URL(request.url).searchParams.get("soy") as Quien;
    if (!QUIENES.includes(quien) || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Sala no disponible.", { status: 426 });
    const { 0: client, 1: server } = new WebSocketPair();
    server.accept();
    const previous = this.sockets.get(quien);
    this.sockets.set(quien, server);
    previous?.close(4001, "otro dispositivo");
    server.addEventListener("message", event => {
      if (this.sockets.get(quien) !== server) return;
      if (event.data === "ping") { server.send("pong"); return; }
      const m = limpiarMensaje(event.data);
      if (!m) return;
      if (m.t === "dentro") this.dentro.add(quien);
      if (m.t === "ir") this.pos[quien] = { x: m.x as number, z: m.z as number };
      if (m.t === "etapa" && quien === "ana") this.etapa = m.etapa as string;
      if (m.t === "timbre") this.timbre = true;
      if (m.t === "abre") this.timbre = false;
      if (m.t === "musica") this.musica = (m.i as number) < 0 ? null : { i: m.i as number, desde: Date.now() };
      this.enviar(quien === "ana" ? "ricardo" : "ana", { ...m, de: quien });
    });
    const salir = () => {
      if (this.sockets.get(quien) !== server) return;
      this.sockets.delete(quien); this.dentro.delete(quien);
      if (quien === "ricardo") this.timbre = false; else this.etapa = "";
      if (!this.sockets.size) { this.musica = null; this.pos = {}; }
      this.enviar(quien === "ana" ? "ricardo" : "ana", { t: "salio", de: quien });
    };
    server.addEventListener("close", salir);
    server.addEventListener("error", salir);
    this.enviar(quien, { t: "estado", presentes: [...this.sockets.keys()], dentro: [...this.dentro], pos: this.pos, etapa: this.etapa, timbre: this.timbre, musica: this.musica && { i: this.musica.i, segundos: (Date.now() - this.musica.desde) / 1000 } });
    this.enviar(quien === "ana" ? "ricardo" : "ana", { t: "llego", de: quien });
    return new Response(null, { status: 101, webSocket: client });
  }

  private enviar(a: Quien, mensaje: unknown) {
    try { this.sockets.get(a)?.send(JSON.stringify(mensaje)); } catch { this.sockets.delete(a); }
  }
}
