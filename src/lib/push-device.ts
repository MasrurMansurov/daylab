"use client"

import { removePushSubscription, savePushSubscription } from "@/app/actions/reminders"

/**
 * This device's push subscription, shared by the settings card, the sync on
 * app open (<PushSync />) and sign-out.
 */

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""
/** Set while the person wants reminders on this device (survives a revoked subscription). */
const WANTED_KEY = "daylab:push-wanted"
/** Endpoint already confirmed with the server in this app session. */
const SYNCED_KEY = "daylab:push-synced"

const storage = {
  get: (s: Storage, k: string) => {
    try {
      return s.getItem(k)
    } catch {
      return null
    }
  },
  set: (s: Storage, k: string, v: string | null) => {
    try {
      if (v === null) s.removeItem(k)
      else s.setItem(k, v)
    } catch {}
  },
}

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
}

export function base64UrlToUint8Array(base64Url: string) {
  const padded = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
}

export async function getRegistration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? navigator.serviceWorker.register("/sw.js", { scope: "/" })
}

async function save(sub: PushSubscription) {
  const json = sub.toJSON()
  const res = await savePushSubscription({
    endpoint: sub.endpoint,
    p256dh: json.keys?.p256dh ?? "",
    auth: json.keys?.auth ?? "",
    userAgent: navigator.userAgent.slice(0, 300),
  })
  if (res.ok) storage.set(sessionStorage, SYNCED_KEY, sub.endpoint)
  return res
}

/** Subscribe this browser (permission must already be granted) and store it for the signed-in user. */
export async function subscribeThisDevice() {
  const reg = await getRegistration()
  await navigator.serviceWorker.ready
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(VAPID_PUBLIC_KEY) }))
  const res = await save(sub)
  if (res.ok) storage.set(localStorage, WANTED_KEY, "1")
  return res
}

export type PushReadiness = "ok" | "ios-install" | "unsupported" | "denied" | "error"

/** Why this browser can't receive pushes (null = it can). No prompts. */
export function pushBlocker(): Exclude<PushReadiness, "ok" | "error"> | null {
  if (!pushSupported()) {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    const standalone = window.matchMedia("(display-mode: standalone)").matches
    return isIOS && !standalone ? "ios-install" : "unsupported"
  }
  return Notification.permission === "denied" ? "denied" : null
}

/**
 * Make sure this browser gets reminders: ask for permission (call this right
 * from a click — browsers only allow the prompt then), subscribe the device,
 * then switch reminders on via `turnOn`.
 */
export async function ensurePushOn(turnOn: () => Promise<{ ok: boolean }>): Promise<PushReadiness> {
  const blocker = pushBlocker()
  if (blocker) return blocker
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission()
  if (permission !== "granted") return "denied"
  try {
    const sub = await subscribeThisDevice()
    if (!sub.ok) return "error"
    return (await turnOn()).ok ? "ok" : "error"
  } catch {
    return "error"
  }
}

/** Stop pushes to this browser: server row, browser subscription and the "wanted" flag. */
export async function unsubscribeThisDevice() {
  storage.set(localStorage, WANTED_KEY, null)
  storage.set(sessionStorage, SYNCED_KEY, null)
  if (!pushSupported()) return
  try {
    const reg = await navigator.serviceWorker.getRegistration("/")
    const sub = await reg?.pushManager.getSubscription()
    if (!sub) return
    await removePushSubscription(sub.endpoint).catch(() => {})
    await sub.unsubscribe()
  } catch {
    // best effort
  }
}

/**
 * On app open: confirm this device's subscription with the server (fresh keys,
 * "seen" time, the signed-in owner). If the browser dropped the subscription
 * (iOS revokes them; endpoints rotate) but the person wants reminders here,
 * subscribe again — permission is already granted, so nothing is asked.
 */
export async function syncThisDevice() {
  if (!pushSupported() || Notification.permission !== "granted") return
  const reg = await navigator.serviceWorker.getRegistration("/")
  if (!reg) return
  const sub = await reg.pushManager.getSubscription()
  if (sub) {
    if (storage.get(sessionStorage, SYNCED_KEY) !== sub.endpoint) await save(sub)
    return
  }
  if (storage.get(localStorage, WANTED_KEY) === "1" && VAPID_PUBLIC_KEY) await subscribeThisDevice()
}
