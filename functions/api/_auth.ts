const encoder = new TextEncoder();
const ITERATIONS = 100000;
const SESSION_DAYS = 30;

export interface AuthEnv { DB: any; }

export function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}
export function cookieValue(request: Request, name: string) {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}
function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value: string) {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}
export async function passwordHash(password: string, salt?: Uint8Array) {
  const actualSalt = salt || crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: actualSalt, iterations: ITERATIONS }, key, 256);
  return { salt: toBase64(actualSalt), hash: toBase64(new Uint8Array(bits)) };
}
export async function verifyPassword(password: string, salt: string, expected: string) {
  const actual = await passwordHash(password, fromBase64(salt));
  const a = fromBase64(actual.hash), b = fromBase64(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
export async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return toBase64(new Uint8Array(digest));
}
export async function createSession(request: Request, env: AuthEnv, userId: string) {
  const token = toBase64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO auth_sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, tokenHash, expires, new Date().toISOString()).run();
  return { "set-cookie": `tc_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}` };
}
export async function currentUser(request: Request, env: AuthEnv) {
  const token = cookieValue(request, "tc_session");
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare("SELECT u.id, u.username, u.email FROM auth_sessions s JOIN auth_users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1")
    .bind(tokenHash, new Date().toISOString()).first();
  return row || null;
}
export async function clearSession(request: Request, env: AuthEnv) {
  const token = cookieValue(request, "tc_session");
  if (token) {
    const tokenHash = await sha256(token);
    await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
  return { "set-cookie": "tc_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" };
}
export function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
