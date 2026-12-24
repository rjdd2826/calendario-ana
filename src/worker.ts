import { clearCookie, createCookie, hmac, readSession, sameOriginMutation, verifyPassword, type Session } from "./auth";
import { allGifts, bogotaDate, bogotaHour, ensureDatabase, getGift, giftDay, isGiftAvailable, saveSetting, settings, validateGift } from "./db";
import type { Block, Gift } from "./shared";
import { regalo25 } from "./regalo25";

export { CasitaSala } from "./casita-sala";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA: R2Bucket;
  CASITA: DurableObjectNamespace;
  ADMIN_PASSWORD_HASH: string;
  GUEST_PASSWORD_HASH: string;
  SESSION_SECRET: string;
}

const PRIVATE_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
const RESPONSE_TYPES = new Set(["poll", "question", "multi", "quiz", "truth", "rating", "imageVote", "reaction", "message", "wish", "drawing", "capsule", "voucher", "mission", "casa", "acuerdo", "experiencia"]);
const MAX_UPLOAD = 12 * 1024 * 1024;
const SHARED_ALBUM_DAY = 6;
const SHARED_ALBUM_BLOCK = "shared-album";
const SHARED_ALBUM_LIMIT = 8;
const SHARED_PHOTO_TYPES = new Set(["image/webp", "image/png", "image/jpeg", "image/avif"]);

function json(value: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(value, { status, headers: { ...PRIVATE_HEADERS, ...headers } });
}

function error(message: string, status = 400): Response { return json({ error: message }, status); }
function unauthorized(): Response { return error("Inicia sesión para continuar.", 401); }
function forbidden(): Response { return error("No tienes permiso para esta acción.", 403); }
function requireAdmin(session: Session | null): Response | null { return session?.role === "admin" ? null : unauthorized(); }

async function bodyJson(request: Request, maxBytes = 200_000): Promise<unknown> {
  if (Number(request.headers.get("Content-Length") || 0) > maxBytes) throw new Error("El archivo o mensaje es demasiado grande.");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new Error("El archivo o mensaje es demasiado grande.");
  return JSON.parse(text);
}

function mediaIds(value: unknown, result = new Set<string>()): Set<string> {
  if (typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value)) result.add(value);
  else if (Array.isArray(value)) value.forEach((item) => mediaIds(item, result));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => mediaIds(item, result));
  return result;
}

function greeting(hour: number): string {
  return hour < 12 ? "Buenos días, mi amor" : hour < 19 ? "Buenas tardes, mi amor" : "Buenas noches, mi amor";
}

async function login(request: Request, env: Env): Promise<Response> {
  const body = await bodyJson(request, 2_000) as { role?: string; password?: string };
  if ((body?.role !== "guest" && body?.role !== "admin") || typeof body.password !== "string" || body.password.length > 250) return error("Datos de acceso inválidos.");
  if (!env.ADMIN_PASSWORD_HASH || !env.GUEST_PASSWORD_HASH || !env.SESSION_SECRET) return error("Faltan las claves del servidor. Revisa la configuración.", 503);
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const key = await hmac(`${ip}|${body.role}`, env.SESSION_SECRET);
  const now = Date.now();
  const attempts = await env.DB.prepare("SELECT count, expires_at FROM login_attempts WHERE key=?1").bind(key).first<{ count: number; expires_at: number }>();
  if (attempts && attempts.expires_at > now && attempts.count >= 5) return error("Demasiados intentos. Prueba en quince minutos.", 429);
  const hash = body.role === "admin" ? env.ADMIN_PASSWORD_HASH : env.GUEST_PASSWORD_HASH;
  if (!await verifyPassword(body.password, hash)) {
    await env.DB.prepare("INSERT INTO login_attempts(key,count,expires_at) VALUES(?1,1,?2) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<?3 THEN 1 ELSE count+1 END, expires_at=CASE WHEN expires_at<?3 THEN ?2 ELSE expires_at END").bind(key, now + 15 * 60_000, now).run();
    await new Promise((resolve) => setTimeout(resolve, 350));
    return error("Clave incorrecta.", 401);
  }
  await env.DB.prepare("DELETE FROM login_attempts WHERE key=?1").bind(key).run();
  const cookie = await createCookie(body.role, env.SESSION_SECRET, new URL(request.url).protocol === "https:");
  return json({ ok: true, role: body.role }, 200, { "Set-Cookie": cookie });
}

async function calendar(env: Env, preview: boolean): Promise<Response> {
  const today = bogotaDate();
  const [gifts, opened, config] = await Promise.all([
    allGifts(env.DB),
    env.DB.prepare("SELECT day FROM progress").all<{ day: number }>(),
    settings(env.DB),
  ]);
  const openedDays = new Set(opened.results.map((row) => row.day));
  return json({
    date: today,
    greeting: greeting(bogotaHour()),
    settings: { recipient: config.recipient, dedication: config.dedication, theme: config.theme, signoff: config.signoff },
    days: gifts.map(({ day, published, draft }) => {
      const visibleGift = preview ? draft : published && isGiftAvailable(published, today) ? published : null;
      return {
        day,
        status: preview ? "preview" : openedDays.has(day) ? "opened" : isGiftAvailable(published, today) ? "available" : "locked",
        cover: visibleGift?.cover || "sealed",
        coverMediaId: visibleGift?.coverMediaId || null,
        palette: visibleGift?.palette || "pine",
        wrap: visibleGift?.wrap || "box",
        today: today === `2026-12-${String(day).padStart(2, "0")}`,
      };
    }),
    openedCount: preview ? 0 : openedDays.size,
    ...(preview || isGiftAvailable(regalo25, today) ? { extra: { day: 25 } } : {}),
    preview,
  });
}

async function guestGift(env: Env, day: number, preview: boolean, markOpen: boolean): Promise<Response> {
  const stored = await getGift(env.DB, day);
  if (!stored) return error("Regalo no encontrado.", 404);
  const data = preview ? stored.draft : stored.published;
  if (!data) return error("Este regalo todavía no está publicado.", 404);
  if (!preview && !isGiftAvailable(data)) return error("Esta sorpresa aún no se puede abrir.", 403);
  if (markOpen && !preview) {
    await env.DB.prepare("INSERT OR IGNORE INTO progress(day,opened_at) VALUES(?1,?2)").bind(day, new Date().toISOString()).run();
  }
  return json({ gift: data, preview });
}

async function saveResponse(request: Request, env: Env): Promise<Response> {
  const input = await bodyJson(request, 110_000) as { id?: string; day?: number; blockId?: string; value?: unknown };
  const day = giftDay(String(input.day));
  if (!day || !/^[\w-]{1,80}$/.test(input.blockId || "") || !/^[0-9a-f-]{36}$/i.test(input.id || "")) return error("Respuesta inválida.");
  const stored = await getGift(env.DB, day);
  if (!stored?.published || !isGiftAvailable(stored.published)) return error("Este regalo aún está cerrado.", 403);
  const block = stored.published.blocks.find((item) => item.id === input.blockId);
  if (!block || !RESPONSE_TYPES.has(block.type)) return error("Pregunta no encontrada.", 404);
  const value = JSON.stringify(input.value);
  if (!value || value.length > (block.type === "drawing" || block.type === "acuerdo" ? 100_000 : 5_000)) return error("La respuesta es demasiado larga.");
  if (block.type === "acuerdo") {
    const signature = input.value && typeof input.value === "object" ? (input.value as { signature?: unknown }).signature : null;
    if (typeof signature !== "string" || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signature)) return error("La firma no tiene un formato válido.");
  }
  const existing = await env.DB.prepare("SELECT id,editable FROM responses WHERE day=?1 AND block_id=?2").bind(day, block.id).first<{ id: string; editable: number }>();
  if (existing?.id === input.id) return json({ ok: true, repeated: true });
  if (existing && !existing.editable) return error("Esta respuesta ya fue enviada.", 409);
  const editable = block.data.editable === false ? 0 : 1;
  const now = new Date().toISOString();
  await env.DB.prepare("INSERT INTO responses(id,day,block_id,kind,value_json,editable,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?7) ON CONFLICT(day,block_id) DO UPDATE SET id=excluded.id,value_json=excluded.value_json,updated_at=excluded.updated_at").bind(input.id, day, block.id, block.type, value, editable, now).run();
  return json({ ok: true });
}

async function guestResponses(env: Env, day: number): Promise<Response> {
  const gift = await getGift(env.DB, day);
  if (!gift?.published || !isGiftAvailable(gift.published)) return error("Este regalo aún está cerrado.", 403);
  const rows = await env.DB.prepare("SELECT block_id,value_json,updated_at FROM responses WHERE day=?1 AND block_id!=?2").bind(day, SHARED_ALBUM_BLOCK).all<{ block_id: string; value_json: string; updated_at: string }>();
  return json({ responses: rows.results.map((row) => ({ blockId: row.block_id, value: JSON.parse(row.value_json), updatedAt: row.updated_at })) });
}

async function sharedAlbumGift(env: Env, day: number, preview: boolean): Promise<Gift | null> {
  if (day !== SHARED_ALBUM_DAY) return null;
  const stored = await getGift(env.DB, day);
  const gift = preview ? stored?.draft : stored?.published;
  if (!gift || (!preview && !isGiftAvailable(gift)) || !gift.blocks.some((block) => block.type === "album")) return null;
  return gift;
}

async function sharedAlbumPhotoIds(env: Env): Promise<string[]> {
  const row = await env.DB.prepare("SELECT value_json FROM responses WHERE day=?1 AND block_id=?2").bind(SHARED_ALBUM_DAY, SHARED_ALBUM_BLOCK).first<{ value_json: string }>();
  if (!row) return [];
  try {
    const value: unknown = JSON.parse(row.value_json);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)) : [];
  } catch { return []; }
}

async function guestAlbumPhotos(env: Env, day: number, preview: boolean): Promise<Response> {
  if (day !== SHARED_ALBUM_DAY) return error("Álbum no encontrado.", 404);
  if (!await sharedAlbumGift(env, day, preview)) return error("El álbum todavía está cerrado.", 403);
  const ids = await sharedAlbumPhotoIds(env);
  if (!ids.length) return json({ photos: [], limit: SHARED_ALBUM_LIMIT });
  const placeholders = ids.map(() => "?").join(",");
  const rows = await env.DB.prepare(`SELECT id,size,created_at FROM media WHERE mime LIKE 'image/%' AND id IN (${placeholders})`).bind(...ids).all<{ id: string; size: number; created_at: string }>();
  const byId = new Map(rows.results.map((row) => [row.id, row]));
  return json({
    photos: ids.flatMap((id) => { const row = byId.get(id); return row ? [{ id, size: row.size, createdAt: row.created_at }] : []; }),
    limit: SHARED_ALBUM_LIMIT,
  });
}

async function uploadGuestAlbumPhoto(request: Request, env: Env, day: number, preview: boolean): Promise<Response> {
  if (day !== SHARED_ALBUM_DAY) return error("Álbum no encontrado.", 404);
  if (preview) return error("En la vista de revisión no se guardan fotos.", 403);
  if (!await sharedAlbumGift(env, day, preview)) return error("El álbum todavía está cerrado.", 403);
  const mime = (request.headers.get("Content-Type") || "").split(";")[0].toLowerCase();
  const sizeHeader = Number(request.headers.get("Content-Length") || 0);
  if (!SHARED_PHOTO_TYPES.has(mime) || sizeHeader > MAX_UPLOAD) return error("Elige una foto JPG, PNG, WebP o AVIF de hasta 12 MB.", 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_UPLOAD || !sniffMime(bytes, mime)) return error("Esta foto no se pudo leer. Prueba con otra imagen.", 415);

  const currentIds = await sharedAlbumPhotoIds(env);
  if (currentIds.length >= SHARED_ALBUM_LIMIT) return error("El álbum ya tiene sus 8 fotos. ♡", 409);

  const id = crypto.randomUUID();
  const extension = mime === "image/jpeg" ? "jpg" : mime.slice("image/".length);
  const name = `recuerdo-de-ayer-${id.slice(0, 8)}.${extension}`;
  const key = `media/${id}`;
  const now = new Date().toISOString();
  await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: mime } });
  try {
    await env.DB.prepare("INSERT INTO media(id,object_key,name,mime,size,created_at) VALUES(?1,?2,?3,?4,?5,?6)").bind(id, key, name, mime, bytes.length, now).run();
    const result = await env.DB.prepare("INSERT INTO responses(id,day,block_id,kind,value_json,editable,created_at,updated_at) VALUES(?1,?2,?3,'album',json_array(?4),1,?5,?5) ON CONFLICT(day,block_id) DO UPDATE SET value_json=json_insert(responses.value_json,'$[#]',?4),updated_at=?5 WHERE json_array_length(responses.value_json)<?6")
      .bind(crypto.randomUUID(), day, SHARED_ALBUM_BLOCK, id, now, SHARED_ALBUM_LIMIT).run();
    if (result.meta.changes === 0) {
      await env.DB.prepare("DELETE FROM media WHERE id=?1").bind(id).run();
      await env.MEDIA.delete(key);
      return error("El álbum ya tiene sus 8 fotos. ♡", 409);
    }
  } catch (cause) {
    await env.DB.prepare("DELETE FROM media WHERE id=?1").bind(id).run();
    await env.MEDIA.delete(key);
    throw cause;
  }
  return json({ ok: true, id }, 201);
}

async function missYou(env: Env): Promise<Response> {
  const row = await env.DB.prepare("SELECT id,value_json FROM responses WHERE day=0 AND block_id='miss-you'").first<{ id: string; value_json: string }>();
  const count = row ? Math.min(10_000, Number(JSON.parse(row.value_json)) + 1) : 1;
  const now = new Date().toISOString();
  await env.DB.prepare("INSERT INTO responses(id,day,block_id,kind,value_json,editable,created_at,updated_at) VALUES(?1,0,'miss-you','reaction',?2,1,?3,?3) ON CONFLICT(day,block_id) DO UPDATE SET value_json=excluded.value_json,updated_at=excluded.updated_at").bind(row?.id || crypto.randomUUID(), JSON.stringify(count), now).run();
  return json({ ok: true, count });
}

async function serveMedia(env: Env, id: string, admin: boolean, preview: boolean): Promise<Response> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return error("Archivo no encontrado.", 404);
  const media = await env.DB.prepare("SELECT object_key,mime,name FROM media WHERE id=?1").bind(id).first<{ object_key: string; mime: string; name: string }>();
  if (!media) return error("Archivo no encontrado.", 404);
  if (!admin) {
    const gifts = await allGifts(env.DB);
    const listedInGift = gifts.some(({ draft, published }) => {
      const gift = preview ? draft : published;
      return Boolean(gift && (preview || isGiftAvailable(gift)) && (gift.coverMediaId === id || mediaIds(gift.blocks).has(id)));
    });
    const sharedAlbumIds = listedInGift ? [] : await sharedAlbumPhotoIds(env);
    const sharedAlbum = sharedAlbumIds.includes(id) && Boolean(await sharedAlbumGift(env, SHARED_ALBUM_DAY, preview));
    const permitted = listedInGift || sharedAlbum;
    if (!permitted) return forbidden();
  }
  const object = await env.MEDIA.get(media.object_key);
  if (!object) return error("Archivo no encontrado.", 404);
  return new Response(object.body, { headers: {
    "Content-Type": media.mime,
    "Content-Length": String(object.size),
    "Content-Disposition": `inline; filename="${media.name.replace(/["\\\r\n]/g, "_")}"`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  } });
}

function sniffMime(bytes: Uint8Array, claimed: string): boolean {
  if (claimed === "image/webp") return bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (claimed === "image/png") return bytes.slice(0, 8).every((b, i) => b === [137, 80, 78, 71, 13, 10, 26, 10][i]);
  if (claimed === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (claimed === "image/avif") return String.fromCharCode(...bytes.slice(4, 12)).includes("ftypavif");
  if (claimed === "audio/mpeg") return (bytes[0] === 73 && bytes[1] === 68 && bytes[2] === 51) || (bytes[0] === 255 && (bytes[1] & 224) === 224);
  if (claimed === "audio/ogg") return String.fromCharCode(...bytes.slice(0, 4)) === "OggS";
  if (claimed === "audio/wav") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WAVE";
  if (claimed === "video/mp4") return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  if (claimed === "video/webm") return bytes[0] === 26 && bytes[1] === 69 && bytes[2] === 223 && bytes[3] === 163;
  return false;
}

async function uploadMedia(request: Request, env: Env): Promise<Response> {
  const mime = (request.headers.get("Content-Type") || "").split(";")[0].toLowerCase();
  const sizeHeader = Number(request.headers.get("Content-Length") || 0);
  if (sizeHeader > MAX_UPLOAD || !["image/webp", "image/png", "image/jpeg", "image/avif", "audio/mpeg", "audio/ogg", "audio/wav", "video/mp4", "video/webm"].includes(mime)) return error("Formato no permitido o archivo mayor a 12 MB.", 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_UPLOAD || !sniffMime(bytes, mime)) return error("El archivo no coincide con su formato declarado.", 415);
  const id = crypto.randomUUID();
  const name = decodeURIComponent(request.headers.get("X-File-Name") || "archivo").slice(0, 120).replace(/[\\/\r\n"]/g, "_");
  const key = `media/${id}`;
  await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: mime } });
  const createdAt = new Date().toISOString();
  try {
    await env.DB.prepare("INSERT INTO media(id,object_key,name,mime,size,created_at) VALUES(?1,?2,?3,?4,?5,?6)").bind(id, key, name, mime, bytes.length, createdAt).run();
  } catch (cause) {
    await env.MEDIA.delete(key);
    throw cause;
  }
  return json({ id, name, mime, size: bytes.length, createdAt }, 201);
}

async function mediaList(env: Env): Promise<Response> {
  const rows = await env.DB.prepare("SELECT id,name,mime,size,created_at FROM media ORDER BY created_at DESC LIMIT 200").all<{ id: string; name: string; mime: string; size: number; created_at: string }>();
  return json({ media: rows.results.map((row) => ({ id: row.id, name: row.name, mime: row.mime, size: row.size, createdAt: row.created_at })) });
}

async function removeMedia(env: Env, id: string): Promise<Response> {
  const row = await env.DB.prepare("SELECT object_key FROM media WHERE id=?1").bind(id).first<{ object_key: string }>();
  if (!row) return error("Archivo no encontrado.", 404);
  if ((await sharedAlbumPhotoIds(env)).includes(id)) return error("Esta foto pertenece al álbum de ayer y no se puede borrar desde aquí.", 409);
  const gifts = await allGifts(env.DB);
  if (gifts.some(({ draft, published }) => draft.coverMediaId === id || mediaIds(draft.blocks).has(id) || (published && (published.coverMediaId === id || mediaIds(published.blocks).has(id))))) return error("Este archivo está en un regalo. Retíralo antes de eliminarlo.", 409);
  await env.MEDIA.delete(row.object_key);
  await env.DB.prepare("DELETE FROM media WHERE id=?1").bind(id).run();
  return json({ ok: true });
}

async function adminResponses(env: Env): Promise<Response> {
  const rows = await env.DB.prepare("SELECT id,day,block_id,kind,value_json,created_at,updated_at FROM responses WHERE block_id!=?1 ORDER BY updated_at DESC LIMIT 500").bind(SHARED_ALBUM_BLOCK).all<{ id: string; day: number; block_id: string; kind: string; value_json: string; created_at: string; updated_at: string }>();
  return json({ responses: rows.results.map((row) => ({ id: row.id, day: row.day, blockId: row.block_id, kind: row.kind, value: JSON.parse(row.value_json), createdAt: row.created_at, updatedAt: row.updated_at })) });
}

async function exportBackup(env: Env): Promise<Response> {
  const [gifts, config, progress, responses, media] = await Promise.all([
    allGifts(env.DB), settings(env.DB),
    env.DB.prepare("SELECT day,opened_at FROM progress").all(),
    env.DB.prepare("SELECT * FROM responses").all(),
    env.DB.prepare("SELECT id,object_key,name,mime,size,created_at FROM media").all<{ id: string; object_key: string; name: string; mime: string; size: number; created_at: string }>(),
  ]);
  const totalMedia = media.results.reduce((sum, item) => sum + item.size, 0);
  if (totalMedia > 20 * 1024 * 1024) return error("La biblioteca supera 20 MB. Descarga primero los archivos grandes desde R2.", 413);
  const mediaFiles = [];
  for (const item of media.results) {
    const object = await env.MEDIA.get(item.object_key);
    if (!object) continue;
    const bytes = new Uint8Array(await object.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    mediaFiles.push({ id: item.id, name: item.name, mime: item.mime, size: item.size, createdAt: item.created_at, data: btoa(binary) });
  }
  return json({ format: "ana-adviento-backup-v1", exportedAt: new Date().toISOString(), gifts, settings: config, progress: progress.results, responses: responses.results, media: mediaFiles }, 200, { "Content-Disposition": `attachment; filename="adviento-ana-${bogotaDate()}.json"` });
}

async function importBackup(request: Request, env: Env): Promise<Response> {
  type BackupResponse = { id: string; day: number; block_id: string; kind: string; value_json: string; editable: number; created_at: string; updated_at: string };
  const input = await bodyJson(request, 30 * 1024 * 1024) as { format?: string; confirm?: string; gifts?: Array<{ day: number; draft: Gift; published: Gift | null }>; settings?: Record<string, string>; progress?: Array<{ day: number; opened_at: string }>; responses?: BackupResponse[]; media?: Array<{ id: string; name: string; mime: string; size: number; data: string }> };
  if (input.confirm !== "IMPORTAR" || input.format !== "ana-adviento-backup-v1" || !Array.isArray(input.gifts) || input.gifts.length !== 24 || !input.settings || !Array.isArray(input.progress) || !Array.isArray(input.responses) || !Array.isArray(input.media)) return error("Copia incompatible o confirmación incorrecta.");
  for (const item of input.gifts) if (!giftDay(String(item.day)) || !validateGift(item.draft, item.day) || (item.published && !validateGift(item.published, item.day))) return error("La copia contiene un regalo inválido.");
  if (new Set(input.gifts.map((item) => item.day)).size !== 24) return error("La copia no tiene 24 días únicos.");
  for (const key of ["recipient", "dedication", "theme", "signoff"]) if (typeof input.settings[key] !== "string" || input.settings[key].length > 500) return error("Configuración inválida.");
  if (input.progress.length > 24 || input.responses.length > 1000) return error("La copia contiene demasiados registros.");
  for (const row of input.progress) if (!giftDay(String(row.day)) || typeof row.opened_at !== "string" || row.opened_at.length > 40) return error("Progreso inválido en la copia.");
  for (const row of input.responses) if (!/^[0-9a-f-]{36}$/i.test(row.id) || !Number.isInteger(row.day) || row.day < 0 || row.day > 24 || !/^[\w-]{1,80}$/.test(row.block_id) || typeof row.kind !== "string" || typeof row.value_json !== "string" || row.value_json.length > 110_000 || typeof row.created_at !== "string" || typeof row.updated_at !== "string") return error("Respuesta inválida en la copia.");
  const files: Array<{ id: string; name: string; mime: string; bytes: Uint8Array }> = [];
  for (const item of input.media) {
    if (!/^[0-9a-f-]{36}$/i.test(item.id) || typeof item.name !== "string" || item.name.length > 120 || typeof item.mime !== "string" || item.data.length > 17_000_000) return error("Archivo inválido en la copia.");
    let bytes: Uint8Array;
    try { bytes = Uint8Array.from(atob(item.data), (char) => char.charCodeAt(0)); } catch { return error("Archivo dañado en la copia."); }
    if (bytes.length !== item.size || bytes.length > MAX_UPLOAD || !sniffMime(bytes, item.mime)) return error("Archivo dañado en la copia.");
    files.push({ id: item.id, name: item.name, mime: item.mime, bytes });
  }
  for (const file of files) await env.MEDIA.put(`media/${file.id}`, file.bytes, { httpMetadata: { contentType: file.mime } });
  const now = new Date().toISOString();
  const statements: D1PreparedStatement[] = [env.DB.prepare("DELETE FROM progress"), env.DB.prepare("DELETE FROM responses"), env.DB.prepare("DELETE FROM media")];
  statements.push(...input.gifts.map((item) => env.DB.prepare("INSERT INTO gifts(day,draft_json,published_json,updated_at,published_at) VALUES(?1,?2,?3,?4,?4) ON CONFLICT(day) DO UPDATE SET draft_json=excluded.draft_json,published_json=excluded.published_json,updated_at=excluded.updated_at,published_at=excluded.published_at").bind(item.day, JSON.stringify(item.draft), item.published ? JSON.stringify(item.published) : null, now)));
  statements.push(...Object.entries(input.settings).filter(([key]) => ["recipient", "dedication", "theme", "signoff"].includes(key)).map(([key, value]) => env.DB.prepare("INSERT INTO settings(key,value) VALUES(?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key, value)));
  statements.push(...input.progress.map((row) => env.DB.prepare("INSERT INTO progress(day,opened_at) VALUES(?1,?2)").bind(row.day, row.opened_at)));
  statements.push(...input.responses.map((row) => env.DB.prepare("INSERT INTO responses(id,day,block_id,kind,value_json,editable,created_at,updated_at) VALUES(?1,?2,?3,?4,?5,?6,?7,?8)").bind(row.id, row.day, row.block_id, row.kind, row.value_json, row.editable ? 1 : 0, row.created_at, row.updated_at)));
  statements.push(...files.map((file) => env.DB.prepare("INSERT INTO media(id,object_key,name,mime,size,created_at) VALUES(?1,?2,?3,?4,?5,?6)").bind(file.id, `media/${file.id}`, file.name, file.mime, file.bytes.length, now)));
  await env.DB.batch(statements);
  return json({ ok: true, gifts: 24, progress: input.progress.length, responses: input.responses.length, media: files.length });
}

async function adminApi(request: Request, env: Env, path: string): Promise<Response> {
  if (path === "/api/admin/gifts" && request.method === "GET") return json({ gifts: await allGifts(env.DB) });
  const giftMatch = path.match(/^\/api\/admin\/gifts\/(\d{1,2})(?:\/(publish|duplicate))?$/);
  if (giftMatch) {
    const day = giftDay(giftMatch[1]);
    if (!day) return error("Día inválido.");
    const action = giftMatch[2];
    if (request.method === "GET" && !action) return json({ gift: await getGift(env.DB, day) });
    if (request.method === "PUT" && !action) {
      const input = await bodyJson(request) as { gift?: Gift; updatedAt?: string };
      if (!validateGift(input.gift, day)) return error("El regalo contiene datos inválidos.");
      const stored = await getGift(env.DB, day);
      if (input.updatedAt && stored && input.updatedAt !== stored.updatedAt) return error("Este regalo cambió en otra pestaña. Recarga antes de guardar.", 409);
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE gifts SET draft_json=?1,updated_at=?2 WHERE day=?3").bind(JSON.stringify(input.gift), now, day).run();
      return json({ ok: true, updatedAt: now });
    }
    if (request.method === "POST" && action === "publish") {
      const stored = await getGift(env.DB, day);
      if (!stored || !validateGift(stored.draft, day)) return error("No se puede publicar este regalo.");
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE gifts SET published_json=draft_json,published_at=?1 WHERE day=?2").bind(now, day).run();
      return json({ ok: true, publishedAt: now });
    }
    if (request.method === "POST" && action === "duplicate") {
      const input = await bodyJson(request, 1_000) as { targetDay?: number };
      const target = giftDay(String(input.targetDay));
      if (!target || target === day) return error("Elige otro día para duplicar.");
      const source = await getGift(env.DB, day);
      if (!source) return error("Regalo no encontrado.", 404);
      const copy: Gift = { ...source.draft, day: target, internalName: `${source.draft.internalName} (copia)`.slice(0, 100), unlockDate: `2026-12-${String(target).padStart(2, "0")}`, blocks: source.draft.blocks.map((block) => ({ ...block, id: crypto.randomUUID() })) };
      const now = new Date().toISOString();
      await env.DB.prepare("UPDATE gifts SET draft_json=?1,updated_at=?2 WHERE day=?3").bind(JSON.stringify(copy), now, target).run();
      return json({ ok: true, targetDay: target, updatedAt: now });
    }
  }
  if (path === "/api/admin/settings" && request.method === "GET") return json({ settings: await settings(env.DB) });
  if (path === "/api/admin/settings" && request.method === "PUT") {
    const input = await bodyJson(request, 3_000) as Record<string, unknown>;
    for (const key of ["recipient", "dedication", "theme", "signoff"]) {
      const value = input[key];
      if (typeof value !== "string" || value.length > 500 || (key === "theme" && !["midnight", "paper", "forest"].includes(value))) return error("Configuración inválida.");
    }
    await env.DB.batch(Object.entries(input).filter(([key]) => ["recipient", "dedication", "theme", "signoff"].includes(key)).map(([key, value]) => env.DB.prepare("INSERT INTO settings(key,value) VALUES(?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key, value)));
    return json({ ok: true });
  }
  if (path === "/api/admin/responses" && request.method === "GET") return adminResponses(env);
  if (path === "/api/admin/media" && request.method === "GET") return mediaList(env);
  if (path === "/api/admin/media" && request.method === "POST") return uploadMedia(request, env);
  const mediaMatch = path.match(/^\/api\/admin\/media\/([0-9a-f-]{36})$/i);
  if (mediaMatch && request.method === "DELETE") return removeMedia(env, mediaMatch[1]);
  if (path === "/api/admin/export" && request.method === "GET") return exportBackup(env);
  if (path === "/api/admin/import" && request.method === "POST") return importBackup(request, env);
  if (path === "/api/admin/reset-progress" && request.method === "POST") {
    const input = await bodyJson(request, 1_000) as { confirm?: string };
    if (input.confirm !== "RESTABLECER") return error("Escribe RESTABLECER para confirmar.");
    await env.DB.prepare("DELETE FROM progress").run();
    return json({ ok: true });
  }
  return error("Ruta no encontrada.", 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const localDemo = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    try {
      if (path === "/") return env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
      if (path === "/admin") return Response.redirect(new URL(localDemo ? "/admin.html" : "/", url), 302);
      if (path === "/admin.html") return localDemo ? env.ASSETS.fetch(new Request(new URL("/admin.html", url), request)) : Response.redirect(new URL("/", url), 302);
      if (path === "/preview") {
        const page = await env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
        const headers = new Headers(page.headers);
        headers.set("Cache-Control", "no-store");
        headers.set("X-Robots-Tag", "noindex, nofollow");
        return new Response(page.body, { status: page.status, statusText: page.statusText, headers });
      }
      if (!path.startsWith("/api/")) return error("Ruta no encontrada.", 404);
      if (!sameOriginMutation(request)) return forbidden();
      const day25 = path.match(/^\/api\/gifts\/25(?:\/(open|responses))?$/);
      if (day25 || path === "/api/casita") {
        const ensayo = url.searchParams.get("preview") === "1";
        if (!ensayo && !isGiftAvailable(regalo25)) return error("Día inválido.");
        if (day25) return json(day25[1] === "responses" ? { responses: [] } : { gift: regalo25, preview: ensayo });
        if (request.headers.get("Origin") && request.headers.get("Origin") !== url.origin && new URL(request.headers.get("Origin")!).host !== request.headers.get("Host")) return forbidden();
        return env.CASITA.get(env.CASITA.idFromName(ensayo ? "ensayo" : "casita")).fetch(request);
      }
      await ensureDatabase(env.DB);
      if (path === "/api/session" && request.method === "GET") return json({ authenticated: false, role: null, date: bogotaDate(), greeting: greeting(bogotaHour()) });
      if (path === "/api/admin" || path.startsWith("/api/admin/")) return localDemo ? adminApi(request, env, path) : error("Ruta no encontrada.", 404);
      if (path === "/api/login" || path === "/api/logout") return error("Ruta no encontrada.", 404);
      const preview = url.searchParams.get("preview") === "1";
      if (path === "/api/calendar" && request.method === "GET") return calendar(env, preview);
      const giftMatch = path.match(/^\/api\/gifts\/(\d{1,2})(?:\/(open|responses))?$/);
      if (giftMatch) {
        const day = giftDay(giftMatch[1]);
        if (!day) return error("Día inválido.");
        if (request.method === "GET" && !giftMatch[2]) return guestGift(env, day, preview, false);
        if (request.method === "POST" && giftMatch[2] === "open") return guestGift(env, day, preview, !preview);
        if (request.method === "GET" && giftMatch[2] === "responses") return guestResponses(env, day);
      }
      const albumMatch = path.match(/^\/api\/gifts\/(\d{1,2})\/photos$/);
      if (albumMatch) {
        const day = giftDay(albumMatch[1]);
        if (!day) return error("Día inválido.");
        if (request.method === "GET") return guestAlbumPhotos(env, day, preview);
        if (request.method === "POST") return uploadGuestAlbumPhoto(request, env, day, preview);
      }
      if (path === "/api/respond" && request.method === "POST") return preview ? error("La vista de revisión no guarda respuestas.", 403) : saveResponse(request, env);
      if (path === "/api/miss-you" && request.method === "POST") return preview ? error("La vista de revisión no cambia el calendario.", 403) : missYou(env);
      const mediaMatch = path.match(/^\/api\/media\/([0-9a-f-]{36})$/i);
      if (mediaMatch && request.method === "GET") return serveMedia(env, mediaMatch[1], localDemo, preview);
      return error("Ruta no encontrada.", 404);
    } catch (cause) {
      console.error(JSON.stringify({ event: "request_error", path, method: request.method, message: cause instanceof Error ? cause.message : "unknown" }));
      if (cause instanceof SyntaxError) return error("El mensaje no tiene un formato válido.");
      if (cause instanceof Error && /demasiado grande/.test(cause.message)) return error(cause.message, 413);
      return error("Ocurrió un problema en el servidor. Inténtalo de nuevo.", 500);
    }
  },
} satisfies ExportedHandler<Env>;
