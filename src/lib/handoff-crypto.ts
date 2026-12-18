/**
 * The one-time code that carries a session and storage from the old address to the new one.
 *
 * The code is 32 random bytes, shown once (in the new address's URL fragment, which no request
 * or Referer carries, and removed from the address bar at once). The database row is found by a
 * hash of the code and its contents are encrypted (AES-GCM) with a key derived from the code, so
 * the table alone reveals nothing: the code is needed to read it. Rows live 2 minutes and are
 * deleted when claimed or expired.
 */

export const HANDOFF_TTL_SECONDS = 120

const enc = new TextEncoder()
const b64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url")
const fromB64url = (s: string) => new Uint8Array(Buffer.from(s, "base64url"))

export function newHandoffCode(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(32)))
}

export const isHandoffCode = (s: unknown): s is string => typeof s === "string" && /^[A-Za-z0-9_-]{43}$/.test(s)

async function sha256(label: string, code: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`${label}:${code}`)))
}

/** The row's id: a hash of the code (the code itself is never stored). */
export async function handoffId(code: string): Promise<string> {
  return Buffer.from(await sha256("daylab-handoff-id", code)).toString("hex")
}

async function key(code: string) {
  return crypto.subtle.importKey("raw", await sha256("daylab-handoff-key", code), "AES-GCM", false, ["encrypt", "decrypt"])
}

export async function sealHandoff(code: string, payload: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(code), enc.encode(JSON.stringify(payload))))
  return `${b64url(iv)}.${b64url(sealed)}`
}

/** The payload, or null if the code doesn't open it. */
export async function openHandoff<T>(code: string, sealed: string): Promise<T | null> {
  try {
    const [iv, data] = sealed.split(".")
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64url(iv) }, await key(code), fromB64url(data))
    return JSON.parse(new TextDecoder().decode(plain)) as T
  } catch {
    return null
  }
}
