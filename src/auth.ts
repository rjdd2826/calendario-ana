export type Role = "guest" | "admin";
export type Session = { role: Role; expires: number; nonce: string };

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const COOKIE = "ana_session";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function hmac(value: string, secret: string): Promise<string> {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(value));
  return toBase64Url(new Uint8Array(signature));
}

export async function createCookie(role: Role, secret: string, secure: boolean): Promise<string> {
  const days = role === "guest" ? 30 : 0.5;
  const payload: Session = { role, expires: Date.now() + days * 86_400_000, nonce: crypto.randomUUID() };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await hmac(encoded, secret);
  const flags = ["Path=/", "HttpOnly", "SameSite=Strict", `Max-Age=${Math.round(days * 86_400)}`];
  if (secure) flags.push("Secure");
  return `${COOKIE}=${encoded}.${signature}; ${flags.join("; ")}`;
}

export function clearCookie(secure: boolean): string {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`;
}

export async function readSession(request: Request, secret: string): Promise<Session | null> {
  const raw = request.headers.get("Cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const [encoded, signature, extra] = raw.split(".");
  if (!encoded || !signature || extra) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), new Uint8Array(fromBase64Url(signature)), encoder.encode(encoded));
    if (!valid) return null;
    const value = JSON.parse(decoder.decode(fromBase64Url(encoded))) as Partial<Session>;
    if ((value.role !== "admin" && value.role !== "guest") || typeof value.expires !== "number" || value.expires < Date.now()) return null;
    return value as Session;
  } catch { return null; }
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [version, iterationsText, saltText, digestText] = stored.split("$");
  const iterations = Number(iterationsText);
  if (version !== "v1" || !Number.isInteger(iterations) || iterations < 80_000 || iterations > 1_000_000 || !saltText || !digestText) return false;
  try {
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new Uint8Array(fromBase64Url(saltText)), iterations, hash: "SHA-256" }, key, 256);
    const expected = fromBase64Url(digestText);
    const actual = new Uint8Array(bits);
    if (expected.length !== actual.length) return false;
    let difference = 0;
    for (let i = 0; i < actual.length; i++) difference |= actual[i] ^ expected[i];
    return difference === 0;
  } catch { return false; }
}

export function sameOriginMutation(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true;
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return false;
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return false;
  return true;
}
