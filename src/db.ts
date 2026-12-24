import { initialGifts, initialSettings } from "./seed";
import { BLOCK_TYPES, type Block, type Gift } from "./shared";

type GiftRow = { day: number; draft_json: string; published_json: string | null; updated_at: string; published_at: string | null };
export type StoredGift = { draft: Gift; published: Gift | null; updatedAt: string; publishedAt: string | null };

let databaseReady = false;

/** Crea las tablas y aplica las migraciones una sola vez por arranque: repetirlas en cada visita agotaba la memoria del servidor. */
export async function ensureDatabase(db: D1Database): Promise<void> {
  if (databaseReady) return;
  await prepareDatabase(db);
  databaseReady = true;
}

async function prepareDatabase(db: D1Database): Promise<void> {
  const table = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='gifts'").first();
  if (!table) {
    await db.batch([
      db.prepare("CREATE TABLE IF NOT EXISTS gifts (day INTEGER PRIMARY KEY CHECK(day BETWEEN 1 AND 24), draft_json TEXT NOT NULL, published_json TEXT, updated_at TEXT NOT NULL, published_at TEXT)"),
      db.prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)"),
      db.prepare("CREATE TABLE IF NOT EXISTS progress (day INTEGER PRIMARY KEY CHECK(day BETWEEN 1 AND 24), opened_at TEXT NOT NULL)"),
      db.prepare("CREATE TABLE IF NOT EXISTS responses (id TEXT PRIMARY KEY, day INTEGER NOT NULL, block_id TEXT NOT NULL, kind TEXT NOT NULL, value_json TEXT NOT NULL, editable INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(day, block_id))"),
      db.prepare("CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, object_key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL)"),
      db.prepare("CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)"),
    ]);
  }
  const row = await db.prepare("SELECT COUNT(*) AS count FROM gifts").first<{ count: number }>();
  if ((row?.count ?? 0) === 0) {
    const now = new Date().toISOString();
    await db.batch([
      ...initialGifts.map((item) => db.prepare("INSERT OR IGNORE INTO gifts(day, draft_json, published_json, updated_at, published_at) VALUES(?1, ?2, ?3, ?4, ?4)").bind(item.day, JSON.stringify(item), JSON.stringify(item), now)),
      ...Object.entries(initialSettings).map(([key, value]) => db.prepare("INSERT OR IGNORE INTO settings(key, value) VALUES(?1, ?2)").bind(key, value)),
    ]);
  }
  const missionRevision = await db.prepare("SELECT value FROM settings WHERE key='day3_mission_v1'").first();
  if (!missionRevision) {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=3 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day3_mission_v1')").bind(JSON.stringify(initialGifts[2]), now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day3_mission_v1','1')"),
    ]);
  }
  const dayOneRevision = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("day1_audio_gift_2026_v1").first<{ value: string }>();
  if (!dayOneRevision) {
    const firstGift = JSON.stringify(initialGifts[0]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=1 AND NOT EXISTS (SELECT 1 FROM settings WHERE key=?3)").bind(firstGift, now, "day1_audio_gift_2026_v1"),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?1,?2)").bind("day1_audio_gift_2026_v1", "1"),
    ]);
  }
  const dayTwoRevision = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("day2_first_meeting_photo_v1").first<{ value: string }>();
  if (!dayTwoRevision) {
    const secondGift = JSON.stringify(initialGifts[1]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=2 AND NOT EXISTS (SELECT 1 FROM settings WHERE key=?3)").bind(secondGift, now, "day2_first_meeting_photo_v1"),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?1,?2)").bind("day2_first_meeting_photo_v1", "1"),
    ]);
  }
  const dayFourRevision = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("day4_constellation_song_v1").first<{ value: string }>();
  if (!dayFourRevision) {
    const fourthGift = JSON.stringify(initialGifts[3]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=4 AND NOT EXISTS (SELECT 1 FROM settings WHERE key=?3)").bind(fourthGift, now, "day4_constellation_song_v1"),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?1,?2)").bind("day4_constellation_song_v1", "1"),
    ]);
  }
  const daySixRevision = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("day6_shared_photo_album_v2").first<{ value: string }>();
  if (!daySixRevision) {
    const sixthGift = JSON.stringify(initialGifts[5]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=6 AND NOT EXISTS (SELECT 1 FROM settings WHERE key=?3)").bind(sixthGift, now, "day6_shared_photo_album_v2"),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?1,?2)").bind("day6_shared_photo_album_v2", "1"),
    ]);
  }
  const dayEightRevision = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("day8_candle_gift_v1").first<{ value: string }>();
  if (!dayEightRevision) {
    const eighthGift = JSON.stringify(initialGifts[7]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=8 AND NOT EXISTS (SELECT 1 FROM settings WHERE key=?3)").bind(eighthGift, now, "day8_candle_gift_v1"),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?1,?2)").bind("day8_candle_gift_v1", "1"),
    ]);
  }
  const dayTenRevision = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("day10_reunion_ticket_v1").first<{ value: string }>();
  if (!dayTenRevision) {
    const tenthGift = JSON.stringify(initialGifts[9]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=10 AND NOT EXISTS (SELECT 1 FROM settings WHERE key=?3)").bind(tenthGift, now, "day10_reunion_ticket_v1"),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES(?1,?2)").bind("day10_reunion_ticket_v1", "1"),
    ]);
  }
  const dayElevenRevision = await db.prepare("SELECT value FROM settings WHERE key='day11_musicbox_mp3_v1'").first();
  if (!dayElevenRevision) {
    const eleventhGift = JSON.stringify(initialGifts[10]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=11 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day11_musicbox_mp3_v1')").bind(eleventhGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day11_musicbox_mp3_v1','1')"),
    ]);
  }
  const dayTwelveRevision = await db.prepare("SELECT value FROM settings WHERE key='day12_snowglobe_v1'").first();
  if (!dayTwelveRevision) {
    const twelfthGift = JSON.stringify(initialGifts[11]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=12 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day12_snowglobe_v1')").bind(twelfthGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day12_snowglobe_v1','1')"),
    ]);
  }
  const dayThirteenRevision = await db.prepare("SELECT value FROM settings WHERE key='day13_letter_v1'").first();
  if (!dayThirteenRevision) {
    const thirteenthGift = JSON.stringify(initialGifts[12]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=13 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day13_letter_v1')").bind(thirteenthGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day13_letter_v1','1')"),
    ]);
  }
  const dayThirteenDisplayRevision = await db.prepare("SELECT value FROM settings WHERE key='day13_letter_v2'").first();
  if (!dayThirteenDisplayRevision) {
    const thirteenthGift = JSON.stringify(initialGifts[12]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=13 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day13_letter_v2')").bind(thirteenthGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day13_letter_v2','1')"),
    ]);
  }
  const dayFourteenCasaRevision = await db.prepare("SELECT value FROM settings WHERE key='day14_casa_v1'").first();
  if (!dayFourteenCasaRevision) {
    const fourteenthGift = JSON.stringify(initialGifts[13]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=14 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day14_casa_v1')").bind(fourteenthGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day14_casa_v1','1')"),
    ]);
  }
  const daySixteenAgreementRevision = await db.prepare("SELECT value FROM settings WHERE key='day16_agreement_v1'").first();
  if (!daySixteenAgreementRevision) {
    const sixteenthGift = JSON.stringify(initialGifts[15]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=16 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day16_agreement_v1')").bind(sixteenthGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day16_agreement_v1','1')"),
    ]);
  }
  const daySeventeenFilmRevision = await db.prepare("SELECT value FROM settings WHERE key='day17_film_v1'").first();
  if (!daySeventeenFilmRevision) {
    const seventeenthGift = JSON.stringify(initialGifts[16]);
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=17 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day17_film_v1')").bind(seventeenthGift, now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day17_film_v1','1')"),
    ]);
  }
  const finalWeekRevision = await db.prepare("SELECT value FROM settings WHERE key='days18to24_v2'").first();
  if (!finalWeekRevision) {
    const now = new Date().toISOString();
    await db.batch([
      ...initialGifts.slice(17, 24).map((item) => db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=?3 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='days18to24_v2')").bind(JSON.stringify(item), now, item.day)),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('days18to24_v2','1')"),
    ]);
  }
  const dayTwentyFourRevision = await db.prepare("SELECT value FROM settings WHERE key='day24_nochebuena_v1'").first();
  if (!dayTwentyFourRevision) {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=24 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day24_nochebuena_v1')").bind(JSON.stringify(initialGifts[23]), now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day24_nochebuena_v1','1')"),
    ]);
  }
  const dayNineteenRevision = await db.prepare("SELECT value FROM settings WHERE key='day19_reencuentro_v1'").first();
  if (!dayNineteenRevision) {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=19 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day19_reencuentro_v1')").bind(JSON.stringify(initialGifts[18]), now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day19_reencuentro_v1','1')"),
    ]);
  }
  const dayTwentyRevision = await db.prepare("SELECT value FROM settings WHERE key='day20_latido_v1'").first();
  if (!dayTwentyRevision) {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=20 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day20_latido_v1')").bind(JSON.stringify(initialGifts[19]), now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day20_latido_v1','1')"),
    ]);
  }
  const dayTwentyThreeRevision = await db.prepare("SELECT value FROM settings WHERE key='day23_radio_canciones_v2'").first();
  if (!dayTwentyThreeRevision) {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE gifts SET draft_json=?1,published_json=?1,updated_at=?2,published_at=?2 WHERE day=23 AND NOT EXISTS (SELECT 1 FROM settings WHERE key='day23_radio_canciones_v2')").bind(JSON.stringify(initialGifts[22]), now),
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('day23_radio_canciones_v2','1')"),
    ]);
  }
}

export function bogotaDate(date = new Date()): string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function bogotaHour(date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", hour: "2-digit", hourCycle: "h23" }).format(date));
}

export function isGiftAvailable(gift: Gift | null, date = bogotaDate()): boolean {
  return Boolean(gift && gift.unlockDate <= date);
}

export function giftDay(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 24 ? n : null;
}

export function validateGift(value: unknown, day: number): value is Gift {
  if (!value || typeof value !== "object") return false;
  const g = value as Partial<Gift>;
  if (g.day !== day || typeof g.internalName !== "string" || g.internalName.length > 100 || typeof g.title !== "string" || !g.title.trim() || g.title.length > 120) return false;
  if (typeof g.unlockDate !== "string" || !/^2026-12-(0[1-9]|1\d|2[0-4])$/.test(g.unlockDate)) return false;
  if (typeof g.cover !== "string" || !/^[a-z]{1,20}$/.test(g.cover)) return false;
  if (g.coverMediaId !== undefined && g.coverMediaId !== "" && (typeof g.coverMediaId !== "string" || !/^[0-9a-f-]{36}$/i.test(g.coverMediaId))) return false;
  if (g.background !== undefined && !["paper", "forest", "midnight"].includes(g.background)) return false;
  if (typeof g.palette !== "string" || !["wine", "pine", "rose", "gold"].includes(g.palette)) return false;
  if (typeof g.wrap !== "string" || !["box", "envelope"].includes(g.wrap)) return false;
  if (typeof g.animation !== "string" || !["ribbon", "fold", "finale"].includes(g.animation)) return false;
  if (typeof g.effects !== "string" || !["gentle", "quiet", "festive"].includes(g.effects)) return false;
  if (typeof g.finalMessage !== "string" || g.finalMessage.length > 300) return false;
  if (!Array.isArray(g.blocks) || g.blocks.length > 40) return false;
  const ids = new Set<string>();
  for (const block of g.blocks) {
    if (!block || typeof block !== "object" || typeof (block as Block).id !== "string" || !/^[\w-]{1,80}$/.test((block as Block).id)) return false;
    if (ids.has((block as Block).id)) return false;
    ids.add((block as Block).id);
    if (!BLOCK_TYPES.includes((block as Block).type) || !isPlainObject((block as Block).data)) return false;
    const serialized = JSON.stringify((block as Block).data);
    if (serialized.length > 12_000) return false;
    const url = (block as Block).data.url;
    if (typeof url === "string" && url && !/^https:\/\//i.test(url)) return false;
  }
  return JSON.stringify(g).length <= 160_000;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype);
}

export async function allGifts(db: D1Database): Promise<Array<{ day: number } & StoredGift>> {
  const rows = await db.prepare("SELECT day, draft_json, published_json, updated_at, published_at FROM gifts ORDER BY day").all<GiftRow>();
  return rows.results.map((row) => ({ day: row.day, draft: JSON.parse(row.draft_json) as Gift, published: row.published_json ? JSON.parse(row.published_json) as Gift : null, updatedAt: row.updated_at, publishedAt: row.published_at }));
}

export async function getGift(db: D1Database, day: number): Promise<StoredGift | null> {
  const row = await db.prepare("SELECT day, draft_json, published_json, updated_at, published_at FROM gifts WHERE day=?1").bind(day).first<GiftRow>();
  return row ? { draft: JSON.parse(row.draft_json) as Gift, published: row.published_json ? JSON.parse(row.published_json) as Gift : null, updatedAt: row.updated_at, publishedAt: row.published_at } : null;
}

export async function settings(db: D1Database): Promise<Record<string, string>> {
  const rows = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  return Object.fromEntries(rows.results.map(({ key, value }) => [key, value]));
}

export async function saveSetting(db: D1Database, key: string, value: string): Promise<void> {
  await db.prepare("INSERT INTO settings(key, value) VALUES(?1, ?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key, value).run();
}
